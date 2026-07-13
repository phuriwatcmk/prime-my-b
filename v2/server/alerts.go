package main

import (
	"fmt"
	"log"
	"math"
	"time"

	"github.com/pocketbase/pocketbase/core"
)

// ═══════════════════════════════════════════════════════════════
// Loss Reduction Alert Engine
// ═══════════════════════════════════════════════════════════════
//
// Stage-specific evaluators with 3-tier thresholds (green/yellow/red)
// from the Coffee Processing Weight Loss IoT Risk document §7.2.
//
// Each alert includes a response protocol telling the farmer
// exactly what action to take.

type alertCandidate struct {
	alertType        string
	severity         string
	alertTier        string // "green" | "yellow" | "red"
	message          string
	sensor           string
	threshold        float64
	currentValue     float64
	responseProtocol string
	processingStage  string
	valueAtRisk      float64
}

// evaluateBatchAlerts runs all stage-specific evaluators for a batch.
func evaluateBatchAlerts(app core.App, batchId string) error {
	if batchId == "" {
		return nil
	}

	batchColl, err := app.FindCollectionByNameOrId("batches")
	if err != nil {
		return err
	}
	batch, err := app.FindRecordById(batchColl, batchId)
	if err != nil {
		return err
	}

	ph := batch.GetFloat("latestPh")
	temp := batch.GetFloat("latestTemp")
	weight := batch.GetFloat("latestWeight")
	co2 := batch.GetFloat("latestCo2")
	humidity := batch.GetFloat("humidityPercent")
	rainDetected := batch.GetBool("rainDetected")
	processType := batch.GetString("processType")
	initialWeight := batch.GetFloat("initialWeightKg")
	processingStage := batch.GetString("processingStage")
	pricePerKg := batch.GetFloat("pricePerKg")

	var candidates []alertCandidate

	// Cherry Reception — time since harvest + pile temperature
	candidates = append(candidates, evaluateCherryReception(app, batch)...)

	// Fermentation — only for methods with a fermentation tank
	if processType == "washed" || processType == "anaerobic" {
		if ph > 0 {
			candidates = append(candidates, evaluateFermentationPH(ph)...)
		}
		if temp > 0 {
			candidates = append(candidates, evaluateFermentationTemp(temp)...)
		}
		if co2 > 0 {
			candidates = append(candidates, evaluateFermentationCO2(co2, processType)...)
		}
	}

	// Drying — all methods dry their beans
	if processingStage == "drying" || processingStage == "" {
		if temp > 0 || humidity > 0 {
			candidates = append(candidates, evaluateDrying(temp, humidity, initialWeight, weight, rainDetected)...)
		}
	}

	// Storage — warehouse monitoring
	if processingStage == "storage" {
		candidates = append(candidates, evaluateStorage(humidity, temp)...)
	}

	// Stage weight loss — compare actual vs expected for current stage
	if weight > 0 && initialWeight > 0 {
		candidates = append(candidates, evaluateStageWeightLoss(initialWeight, weight, processingStage, processType, pricePerKg)...)
	}

	alertsColl, err := app.FindCollectionByNameOrId("alerts")
	if err != nil {
		return err
	}

	for _, c := range candidates {
		if err := createAlertIfNew(app, alertsColl, batchId, c); err != nil {
			log.Printf("Warning: failed to create alert: %v", err)
		}
	}

	return nil
}

// ═══════════════════════════════════════════════════════════════
// Stage Evaluators
// ═══════════════════════════════════════════════════════════════

// ── Cherry Reception ─────────────────────────────────────────

func evaluateCherryReception(app core.App, batch *core.Record) []alertCandidate {
	processingStage := batch.GetString("processingStage")
	if processingStage != "cherry_reception" && processingStage != "" {
		return nil
	}

	startedAt := batch.GetDateTime("startedAt")
	if startedAt.IsZero() {
		return nil
	}

	hoursSinceHarvest := time.Since(startedAt.Time()).Hours()
	// For demo/simulation: if batch has been active < 1h, treat pile temp from latestTemp
	pileTemp := batch.GetFloat("latestTemp")

	var candidates []alertCandidate

	// Time since harvest alert
	switch {
	case hoursSinceHarvest > 12:
		candidates = append(candidates, alertCandidate{
			alertType: "cherry_delayed", severity: "critical", alertTier: "red",
			sensor: "time", threshold: 12, currentValue: hoursSinceHarvest,
			message:            fmt.Sprintf("Cherries waiting %.0fh since harvest — souring risk. Process immediately.", hoursSinceHarvest),
			responseProtocol:   "Spread cherries in shade, increase ventilation, process within 2 hours",
			processingStage:    "cherry_reception",
			valueAtRisk:        computeValueAtRisk(batch, 0.03), // 3% cherry souring loss
		})
	case hoursSinceHarvest > 6:
		candidates = append(candidates, alertCandidate{
			alertType: "cherry_delayed", severity: "medium", alertTier: "yellow",
			sensor: "time", threshold: 6, currentValue: hoursSinceHarvest,
			message:            fmt.Sprintf("Cherries waiting %.0fh — prioritize processing", hoursSinceHarvest),
			responseProtocol:   "Move this batch to front of processing queue",
			processingStage:    "cherry_reception",
			valueAtRisk:        computeValueAtRisk(batch, 0.01),
		})
	}

	// Pile temperature alert
	if pileTemp > 32 {
		candidates = append(candidates, alertCandidate{
			alertType: "cherry_pile_hot", severity: "high", alertTier: "red",
			sensor: "temperature", threshold: 32, currentValue: pileTemp,
			message:            fmt.Sprintf("Cherry pile temp %.1f°C — premature fermentation. Spread immediately.", pileTemp),
			responseProtocol:   "Spread cherries to max 15cm depth, use shade, increase air circulation",
			processingStage:    "cherry_reception",
			valueAtRisk:        computeValueAtRisk(batch, 0.02),
		})
	} else if pileTemp > 28 {
		candidates = append(candidates, alertCandidate{
			alertType: "cherry_pile_warm", severity: "low", alertTier: "yellow",
			sensor: "temperature", threshold: 28, currentValue: pileTemp,
			message:            fmt.Sprintf("Cherry pile %.1f°C — warming, monitor", pileTemp),
			responseProtocol:   "Check pile depth, consider spreading thinner",
			processingStage:    "cherry_reception",
			valueAtRisk:        computeValueAtRisk(batch, 0.005),
		})
	}

	return candidates
}

// ── Fermentation ─────────────────────────────────────────────

func evaluateFermentationPH(ph float64) []alertCandidate {
	switch {
	case ph < 3.5:
		return []alertCandidate{{
			alertType: "ph_critical_low", severity: "critical", alertTier: "red",
			sensor: "ph", threshold: 3.5, currentValue: ph,
			message:            fmt.Sprintf("pH %.2f critically low — over-fermentation. Wash immediately.", ph),
			responseProtocol:   "Stop fermentation NOW. Wash beans thoroughly with clean water. Run through demucilager if available.",
			processingStage:    "fermentation",
			valueAtRisk:        0, // set by caller with batch context
		}}
	case ph < 4.0:
		return []alertCandidate{{
			alertType: "ph_dropped", severity: "high", alertTier: "yellow",
			sensor: "ph", threshold: 4.0, currentValue: ph,
			message:            fmt.Sprintf("pH %.2f approaching over-fermentation zone — prepare to stop", ph),
			responseProtocol:   "Prepare washing station. Check bean surface by touch — when mucilage feels rough/gritty, fermentation is complete.",
			processingStage:    "fermentation",
		}}
	case ph > 5.5:
		return []alertCandidate{{
			alertType: "ph_stalled", severity: "medium", alertTier: "yellow",
			sensor: "ph", threshold: 5.5, currentValue: ph,
			message:            fmt.Sprintf("pH %.2f — fermentation not progressing. Check temperature and tank conditions.", ph),
			responseProtocol:   "Check water temperature. If too cold (<15°C), relocate tank or add warm water. Check for chemical contamination.",
			processingStage:    "fermentation",
		}}
	default:
		// Green tier — no alert
		return nil
	}
}

func evaluateFermentationTemp(temp float64) []alertCandidate {
	switch {
	case temp > 28:
		return []alertCandidate{{
			alertType: "fermentation_hot", severity: "high", alertTier: "red",
			sensor: "temperature", threshold: 28, currentValue: temp,
			message:            fmt.Sprintf("Fermentation tank %.1f°C — too hot, off-flavor risk", temp),
			responseProtocol:   "Cool tank with cold water or shade. If >30°C, stop fermentation and wash immediately.",
			processingStage:    "fermentation",
		}}
	case temp > 25:
		return []alertCandidate{{
			alertType: "fermentation_warm", severity: "low", alertTier: "yellow",
			sensor: "temperature", threshold: 25, currentValue: temp,
			message:            fmt.Sprintf("Fermentation tank %.1f°C — elevated, monitor pH more frequently", temp),
			responseProtocol:   "Increase pH check frequency to every 2 hours. Prepare to stop early.",
			processingStage:    "fermentation",
		}}
	case temp < 15:
		return []alertCandidate{{
			alertType: "fermentation_cold", severity: "medium", alertTier: "yellow",
			sensor: "temperature", threshold: 15, currentValue: temp,
			message:            fmt.Sprintf("Fermentation tank %.1f°C — too cold, fermentation stalled", temp),
			responseProtocol:   "Relocate tank to warmer area or insulate. Expect extended fermentation time.",
			processingStage:    "fermentation",
		}}
	default:
		return nil
	}
}

func evaluateFermentationCO2(co2 float64, processType string) []alertCandidate {
	if processType == "anaerobic" {
		switch {
		case co2 > 70:
			return []alertCandidate{{
				alertType: "co2_critical", severity: "critical", alertTier: "red",
				sensor: "co2", threshold: 70, currentValue: co2,
				message:            fmt.Sprintf("CO₂ %.0f%% — pressure critical. Check relief valve immediately.", co2),
				responseProtocol:   "Release pressure via relief valve. Check tank seal integrity. If pressure keeps building, terminate fermentation.",
				processingStage:    "fermentation",
			}}
		case co2 > 50:
			return []alertCandidate{{
				alertType: "co2_high", severity: "medium", alertTier: "yellow",
				sensor: "co2", threshold: 50, currentValue: co2,
				message:            fmt.Sprintf("CO₂ %.0f%% — high activity, monitor pressure", co2),
				responseProtocol:   "Check pressure gauge. Ensure relief valve is functional.",
				processingStage:    "fermentation",
			}}
		}
		return nil
	}

	// Non-anaerobic: CO2 is less critical
	if co2 > 70 {
		return []alertCandidate{{
			alertType: "co2_high", severity: "medium", alertTier: "yellow",
			sensor: "co2", threshold: 70, currentValue: co2,
			message:            fmt.Sprintf("CO₂ %.0f%% — high activity, ensure ventilation", co2),
			responseProtocol:   "Open tank lid briefly to vent CO₂. Ensure area has adequate airflow.",
			processingStage:    "fermentation",
		}}
	}
	return nil
}

// ── Drying ───────────────────────────────────────────────────

func evaluateDrying(temp float64, humidity float64, initialWeight float64, currentWeight float64, rainDetected bool) []alertCandidate {
	var candidates []alertCandidate

	// Rain detection — always Red
	if rainDetected {
		candidates = append(candidates, alertCandidate{
			alertType: "rain_detected", severity: "critical", alertTier: "red",
			sensor: "rain", threshold: 0, currentValue: 1,
			message:            "Rain detected at drying area — cover beans immediately",
			responseProtocol:   "Cover drying beds with tarpaulin or retractable roof. Move beans under shelter if available.",
			processingStage:    "drying",
		})
	}

	// Ambient RH
	if humidity > 75 {
		candidates = append(candidates, alertCandidate{
			alertType: "drying_humidity_high", severity: "high", alertTier: "red",
			sensor: "humidity", threshold: 75, currentValue: humidity,
			message:            fmt.Sprintf("RH %.0f%% — mold risk. Reduce bed depth, increase airflow.", humidity),
			responseProtocol:   "Reduce drying bed depth to 3-5cm. Turn beans. Use fans for forced airflow. If RH stays >75% for >6h, consider mechanical drying.",
			processingStage:    "drying",
			valueAtRisk:        estimateDryingLoss(initialWeight, currentWeight, 0.02),
		})
	} else if humidity > 65 {
		candidates = append(candidates, alertCandidate{
			alertType: "drying_humidity_elevated", severity: "low", alertTier: "yellow",
			sensor: "humidity", threshold: 65, currentValue: humidity,
			message:            fmt.Sprintf("RH %.0f%% — elevated, increase turning frequency", humidity),
			responseProtocol:   "Increase turning frequency to every 2-3 hours. Monitor for surface mold.",
			processingStage:    "drying",
		})
	}

	// Bean surface temperature — case hardening risk
	if temp > 40 {
		candidates = append(candidates, alertCandidate{
			alertType: "drying_too_hot", severity: "high", alertTier: "red",
			sensor: "temperature", threshold: 40, currentValue: temp,
			message:            fmt.Sprintf("Bean temp %.0f°C — case hardening risk. Shade during peak sun.", temp),
			responseProtocol:   "Add shade (11am-2pm). Reduce bed depth. Turn beans. Check internal moisture — exterior may seal while interior stays wet.",
			processingStage:    "drying",
		})
	} else if temp > 35 {
		candidates = append(candidates, alertCandidate{
			alertType: "drying_warm", severity: "low", alertTier: "yellow",
			sensor: "temperature", threshold: 35, currentValue: temp,
			message:            fmt.Sprintf("Bean temp %.0f°C — drying fast, monitor moisture", temp),
			responseProtocol:   "Consider partial shade during midday. Check moisture content.",
			processingStage:    "drying",
		})
	}

	return candidates
}

// ── Storage ──────────────────────────────────────────────────

func evaluateStorage(humidity float64, temp float64) []alertCandidate {
	var candidates []alertCandidate

	// OTA risk: RH > 65% AND temp > 25°C for extended periods
	if humidity > 65 && temp > 25 {
		candidates = append(candidates, alertCandidate{
			alertType: "storage_ota_risk", severity: "critical", alertTier: "red",
			sensor: "humidity", threshold: 65, currentValue: humidity,
			message:            fmt.Sprintf("RH %.0f%% / %.0f°C — OTA mold risk. Activate dehumidifier immediately.", humidity, temp),
			responseProtocol:   "Activate dehumidifier. Improve ventilation. Check hermetic bag seals. If conditions persist >72h, test for OTA.",
			processingStage:    "storage",
		})
	} else if humidity > 60 || temp > 25 {
		candidates = append(candidates, alertCandidate{
			alertType: "storage_conditions_elevated", severity: "medium", alertTier: "yellow",
			sensor: "humidity", threshold: 60, currentValue: humidity,
			message:            fmt.Sprintf("Storage RH %.0f%% / %.0f°C — elevated, monitor daily", humidity, temp),
			responseProtocol:   "Check warehouse ventilation. Verify hermetic bag integrity. Increase monitoring frequency to daily.",
			processingStage:    "storage",
		})
	}

	// Condensation risk — temp swing >10°C in 24h
	// (requires time-series data; simplified to high humidity + cooling trend)
	if humidity > 60 && temp > 30 {
		candidates = append(candidates, alertCandidate{
			alertType: "storage_condensation", severity: "medium", alertTier: "yellow",
			sensor: "temperature", threshold: 30, currentValue: temp,
			message:            fmt.Sprintf("Storage %.0f°C / RH %.0f%% — condensation risk on cooling", temp, humidity),
			responseProtocol:   "Check for condensation inside bags. Ensure gradual temperature changes. Consider insulated storage.",
			processingStage:    "storage",
		})
	}

	return candidates
}

// ── Stage Weight Loss ────────────────────────────────────────

// expectedRetention returns the expected weight retention % at each processing stage.
// Values from the Coffee Processing Weight Loss document §4.2-4.4.
func expectedRetention(stage string, processType string) float64 {
	type retentionMap map[string]float64
	retentions := map[string]retentionMap{
		"washed": {
			"cherry_reception": 0.92,
			"depulping":        0.43,
			"fermentation":     0.41,
			"washing":          0.40,
			"drying":           0.19,
			"stabilization":    0.19,
			"hulling":          0.15,
			"storage":          0.15,
		},
		"natural": {
			"cherry_reception": 0.92,
			"depulping":        0.92, // natural skips depulping
			"fermentation":     0.92, // natural has no tank
			"washing":          0.92, // natural skips washing
			"drying":           0.20, // whole cherry drying
			"stabilization":    0.20,
			"hulling":          0.15, // all fruit removed at once
			"storage":          0.14,
		},
		"honey": {
			"cherry_reception": 0.92,
			"depulping":        0.43,
			"fermentation":     0.43, // honey has no tank — goes to drying
			"washing":          0.43,
			"drying":           0.20,
			"stabilization":    0.20,
			"hulling":          0.15,
			"storage":          0.14,
		},
	}

	m, ok := retentions[processType]
	if !ok {
		m = retentions["washed"]
	}

	r, ok := m[stage]
	if !ok {
		r = m["drying"] // default
	}
	return r
}

func evaluateStageWeightLoss(initialWeight float64, currentWeight float64, stage string, processType string, pricePerKg float64) []alertCandidate {
	if initialWeight <= 0 || currentWeight <= 0 {
		return nil
	}

	expectedRet := expectedRetention(stage, processType)
	expectedWeight := initialWeight * expectedRet

	// Compute total loss and classify
	lossFromExpected := expectedWeight - currentWeight
	lossPct := (lossFromExpected / expectedWeight) * 100

	// Acceptable deviation: 5% of expected = still "good loss"
	acceptableDeviation := expectedWeight * 0.05

	if lossFromExpected <= acceptableDeviation {
		return nil
	}

	badLossKg := lossFromExpected - acceptableDeviation
	if badLossKg < 0 {
		badLossKg = 0
	}

	// Financial estimate: badLossKg × pricePerKg (green equivalent)
	// Convert to green bean equivalent: multiply by final yield ratio (1/retention at storage)
	finalYieldRatio := expectedRetention("storage", processType)
	greenEquivalent := badLossKg * finalYieldRatio
	goodLossKg := currentWeight - (initialWeight - acceptableDeviation - badLossKg)
	if goodLossKg < 0 {
		goodLossKg = 0
	}

	stageLabel := stageDisplayName(stage)

	switch {
	case lossPct > 25:
		valueAtRisk := math.Round(greenEquivalent*pricePerKg*100) / 100
		return []alertCandidate{{
			alertType: "weight_loss_critical", severity: "critical", alertTier: "red",
			sensor: "weight", threshold: 25, currentValue: lossPct,
			message: fmt.Sprintf("%s: %.1fkg lost (%.0f%% deviation). Possible %s failure — investigate immediately.",
				stageLabel, badLossKg, lossPct, stage),
			responseProtocol:   fmt.Sprintf("Inspect %s area for leaks, theft, spillage. Check for mold or insect activity. Weigh a control sample.", stage),
			processingStage:    stage,
			valueAtRisk:        valueAtRisk,
		}}
	case lossPct > 15:
		valueAtRisk := math.Round(greenEquivalent*pricePerKg*100) / 100
		return []alertCandidate{{
			alertType: "weight_loss_significant", severity: "high", alertTier: "yellow",
			sensor: "weight", threshold: 15, currentValue: lossPct,
			message: fmt.Sprintf("%s: %.1fkg above expected loss (%.0f%% deviation). Check for issues.",
				stageLabel, badLossKg, lossPct),
			responseProtocol:   fmt.Sprintf("Review %s procedures. Check for: excessive drainage, mold, insect damage, measurement error.", stage),
			processingStage:    stage,
			valueAtRisk:        valueAtRisk,
		}}
	default:
		valueAtRisk := math.Round(greenEquivalent*pricePerKg*100) / 100
		return []alertCandidate{{
			alertType: "weight_loss_elevated", severity: "low", alertTier: "yellow",
			sensor: "weight", threshold: 10, currentValue: lossPct,
			message: fmt.Sprintf("%s: %.1fkg above expected (%.0f%% deviation). Monitor trend.",
				stageLabel, badLossKg, lossPct),
			responseProtocol:   fmt.Sprintf("Continue monitoring %s weight. Log the deviation for season review.", stage),
			processingStage:    stage,
			valueAtRisk:        valueAtRisk,
		}}
	}
}

// ═══════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════

func stageDisplayName(stage string) string {
	names := map[string]string{
		"cherry_reception": "Cherry Reception",
		"depulping":        "Depulping",
		"fermentation":     "Fermentation",
		"washing":          "Washing",
		"drying":           "Drying",
		"stabilization":    "Stabilization",
		"hulling":          "Hulling",
		"storage":          "Storage",
	}
	if n, ok := names[stage]; ok {
		return n
	}
	return stage
}

func computeValueAtRisk(batch *core.Record, lossFraction float64) float64 {
	initialWeight := batch.GetFloat("initialWeightKg")
	pricePerKg := batch.GetFloat("pricePerKg")
	if initialWeight <= 0 || pricePerKg <= 0 {
		return 0
	}
	// Estimate green bean equivalent at risk
	finalYieldRatio := 0.15 // ~15% cherry-to-green ratio
	return math.Round(initialWeight*lossFraction*finalYieldRatio*pricePerKg*100) / 100
}

func estimateDryingLoss(initialWeight float64, currentWeight float64, fraction float64) float64 {
	if initialWeight <= 0 {
		return 0
	}
	return math.Round(initialWeight*fraction*0.15*100) / 100 // green bean equivalent estimate
}

func createAlertIfNew(app core.App, alertsColl *core.Collection, batchId string, c alertCandidate) error {
	filter := fmt.Sprintf(`batch="%s" && type="%s" && resolved=false`, batchId, c.alertType)
	existing, _ := app.FindRecordsByFilter(alertsColl, filter, "-created", 1, 0)
	if len(existing) > 0 {
		return nil
	}

	record := core.NewRecord(alertsColl)
	record.Set("batch", batchId)
	record.Set("type", c.alertType)
	record.Set("severity", c.severity)
	record.Set("message", c.message)
	record.Set("sensor", c.sensor)
	record.Set("threshold", c.threshold)
	record.Set("currentValue", c.currentValue)
	record.Set("resolved", false)
	record.Set("alertTier", c.alertTier)

	if c.processingStage != "" {
		record.Set("processingStage", c.processingStage)
	}
	if c.responseProtocol != "" {
		record.Set("responseProtocol", c.responseProtocol)
	}
	if c.valueAtRisk > 0 {
		record.Set("valueAtRisk", c.valueAtRisk)
	}

	return app.Save(record)
}
