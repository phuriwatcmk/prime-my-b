package migrations

import (
	"time"

	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

// ═══════════════════════════════════════════════════════════════
// Seed — populate sample monitoring zones, readings, alerts,
// and loss events for the Loss Reduction Monitor dashboard.
// ═══════════════════════════════════════════════════════════════

func init() {
	m.Register(func(app core.App) error {

		batchesColl, err := app.FindCollectionByNameOrId("batches")
		if err != nil {
			return err
		}
		readingsColl, err := app.FindCollectionByNameOrId("batch_readings")
		if err != nil {
			return err
		}
		alertsColl, err := app.FindCollectionByNameOrId("alerts")
		if err != nil {
			return err
		}
		lossEventsColl, err := app.FindCollectionByNameOrId("loss_events")
		if err != nil {
			return err
		}

		now := time.Now()
		hourAgo := now.Add(-1 * time.Hour)
		twoHoursAgo := now.Add(-2 * time.Hour)
		sixHoursAgo := now.Add(-6 * time.Hour)
		dayAgo := now.Add(-24 * time.Hour)
		twoDaysAgo := now.Add(-48 * time.Hour)

		// ── Zone 1: Washed process — fermentation in progress ──
		z1 := core.NewRecord(batchesColl)
		z1.Set("name", "CM80 Lot 1 — Washed")
		z1.Set("coffeeVariety", "Chiang Mai 80")
		z1.Set("processType", "washed")
		z1.Set("status", "active")
		z1.Set("processingStage", "fermentation")
		z1.Set("monitoringPhases", 1)
		z1.Set("initialWeightKg", 100)
		z1.Set("pricePerKg", 4.50)
		z1.Set("latestPh", 4.35)
		z1.Set("latestTemp", 22.5)
		z1.Set("latestWeight", 41.0)
		z1.Set("goodLossKg", 59.0)
		z1.Set("badLossKg", 0.0)
		z1.Set("lossValueEstimate", 0)
		z1.Set("startedAt", twoDaysAgo)
		if err := app.Save(z1); err != nil {
			return err
		}

		// Zone 1 readings
		createReading(app, readingsColl, z1.Id, 5.80, 21.0, 92.0, 5, 55, false, twoDaysAgo)
		createReading(app, readingsColl, z1.Id, 5.20, 21.5, 85.0, 10, 58, false, dayAgo)
		createReading(app, readingsColl, z1.Id, 4.80, 22.0, 65.0, 18, 60, false, sixHoursAgo)
		createReading(app, readingsColl, z1.Id, 4.50, 22.3, 48.0, 25, 62, false, twoHoursAgo)
		createReading(app, readingsColl, z1.Id, 4.35, 22.5, 41.0, 30, 64, false, hourAgo)

		// Zone 1 alerts — fermentation in green zone
		createAlert(app, alertsColl, z1.Id, "ph_dropped", "low", "yellow",
			"pH 4.35 approaching target zone — prepare to stop",
			"ph", 4.0, 4.35, "fermentation",
			"Prepare washing station. Check bean surface by touch.", 4.50, now)

		// ── Zone 2: Natural process — drying with issues ─────
		z2 := core.NewRecord(batchesColl)
		z2.Set("name", "Catuai Lot 3 — Natural")
		z2.Set("coffeeVariety", "Catuai")
		z2.Set("processType", "natural")
		z2.Set("status", "active")
		z2.Set("processingStage", "drying")
		z2.Set("monitoringPhases", 1)
		z2.Set("initialWeightKg", 200)
		z2.Set("pricePerKg", 5.20)
		z2.Set("latestTemp", 38.0)
		z2.Set("latestWeight", 42.0)
		z2.Set("humidityPercent", 72)
		z2.Set("goodLossKg", 158.0)
		z2.Set("badLossKg", 0.0)
		z2.Set("lossValueEstimate", 0)
		z2.Set("startedAt", twoDaysAgo)
		if err := app.Save(z2); err != nil {
			return err
		}

		createReading(app, readingsColl, z2.Id, 0, 28.0, 190.0, 0, 55, false, twoDaysAgo)
		createReading(app, readingsColl, z2.Id, 0, 32.0, 160.0, 0, 60, false, dayAgo)
		createReading(app, readingsColl, z2.Id, 0, 35.0, 100.0, 0, 65, false, sixHoursAgo)
		createReading(app, readingsColl, z2.Id, 0, 36.0, 65.0, 0, 68, false, twoHoursAgo)
		createReading(app, readingsColl, z2.Id, 0, 38.0, 42.0, 0, 72, false, hourAgo)

		// Zone 2 alerts — drying in yellow zone
		createAlert(app, alertsColl, z2.Id, "drying_humidity_elevated", "low", "yellow",
			"RH 72% — elevated, increase turning frequency",
			"humidity", 65, 72, "drying",
			"Increase turning frequency to every 2-3 hours. Monitor for surface mold.", 31.20, hourAgo)

		createAlert(app, alertsColl, z2.Id, "drying_warm", "low", "yellow",
			"Bean temp 38°C — drying fast, monitor moisture",
			"temperature", 35, 38, "drying",
			"Consider partial shade during midday. Check moisture content.", 20.80, hourAgo)

		// ── Zone 3: Honey process — drying with red alert ────
		z3 := core.NewRecord(batchesColl)
		z3.Set("name", "Geisha Lot 7 — Red Honey")
		z3.Set("coffeeVariety", "Geisha")
		z3.Set("processType", "honey")
		z3.Set("status", "active")
		z3.Set("processingStage", "drying")
		z3.Set("monitoringPhases", 1)
		z3.Set("initialWeightKg", 50)
		z3.Set("pricePerKg", 15.00)
		z3.Set("latestTemp", 42.0)
		z3.Set("latestWeight", 11.5)
		z3.Set("humidityPercent", 78)
		z3.Set("rainDetected", true)
		z3.Set("goodLossKg", 38.5)
		z3.Set("badLossKg", 1.5)
		z3.Set("lossValueEstimate", 11.25)
		z3.Set("startedAt", dayAgo)
		if err := app.Save(z3); err != nil {
			return err
		}

		createReading(app, readingsColl, z3.Id, 0, 30.0, 22.0, 0, 55, false, sixHoursAgo)
		createReading(app, readingsColl, z3.Id, 0, 35.0, 18.0, 0, 62, false, twoHoursAgo)
		createReading(app, readingsColl, z3.Id, 0, 39.0, 13.0, 0, 70, false, hourAgo)
		createReading(app, readingsColl, z3.Id, 0, 42.0, 11.5, 0, 78, true, now)

		// Zone 3 alerts — drying in red zone
		createAlert(app, alertsColl, z3.Id, "rain_detected", "critical", "red",
			"Rain detected at drying area — cover beans immediately",
			"rain", 0, 1, "drying",
			"Cover drying beds with tarpaulin or retractable roof. Move beans under shelter if available.", 112.50, now)

		createAlert(app, alertsColl, z3.Id, "drying_humidity_high", "high", "red",
			"RH 78% — mold risk. Reduce bed depth, increase airflow.",
			"humidity", 75, 78, "drying",
			"Reduce drying bed depth to 3-5cm. Turn beans. Use fans for forced airflow.", 112.50, now)

		createAlert(app, alertsColl, z3.Id, "drying_too_hot", "high", "red",
			"Bean temp 42°C — case hardening risk. Shade during peak sun.",
			"temperature", 40, 42, "drying",
			"Add shade (11am-2pm). Reduce bed depth. Turn beans. Check internal moisture.", 75.00, now)

		// ── Zone 4: Washed process — completed good batch ────
		z4 := core.NewRecord(batchesColl)
		z4.Set("name", "Typica Lot 2 — Washed")
		z4.Set("coffeeVariety", "Typica")
		z4.Set("processType", "washed")
		z4.Set("status", "completed")
		z4.Set("processingStage", "storage")
		z4.Set("monitoringPhases", 2)
		z4.Set("initialWeightKg", 150)
		z4.Set("pricePerKg", 5.00)
		z4.Set("latestPh", 4.10)
		z4.Set("latestTemp", 23.0)
		z4.Set("latestWeight", 22.5)
		z4.Set("humidityPercent", 52)
		z4.Set("goodLossKg", 127.5)
		z4.Set("badLossKg", 0.0)
		z4.Set("lossValueEstimate", 0)
		z4.Set("startedAt", now.Add(-144*time.Hour)) // 6 days ago
		z4.Set("endedAt", now.Add(-96*time.Hour))    // 4 days ago
		if err := app.Save(z4); err != nil {
			return err
		}

		createReading(app, readingsColl, z4.Id, 5.60, 20, 140.0, 0, 50, false, now.Add(-144*time.Hour))
		createReading(app, readingsColl, z4.Id, 4.60, 22, 60.0, 0, 55, false, now.Add(-120*time.Hour))
		createReading(app, readingsColl, z4.Id, 4.10, 23, 28.0, 0, 52, false, now.Add(-96*time.Hour))

		// ── Zone 5: Washed — cherry reception ───────────────
		z5 := core.NewRecord(batchesColl)
		z5.Set("name", "SL28 Lot 4 — Cherries")
		z5.Set("coffeeVariety", "SL28")
		z5.Set("processType", "washed")
		z5.Set("status", "active")
		z5.Set("processingStage", "cherry_reception")
		z5.Set("monitoringPhases", 1)
		z5.Set("initialWeightKg", 80)
		z5.Set("pricePerKg", 4.80)
		z5.Set("latestTemp", 24.0)
		z5.Set("latestWeight", 74.0)
		z5.Set("goodLossKg", 6.0)
		z5.Set("badLossKg", 0.0)
		z5.Set("lossValueEstimate", 0)
		z5.Set("startedAt", twoHoursAgo)
		if err := app.Save(z5); err != nil {
			return err
		}

		createReading(app, readingsColl, z5.Id, 0, 24, 74.0, 0, 50, false, twoHoursAgo)
		createReading(app, readingsColl, z5.Id, 0, 24, 74.0, 0, 50, false, hourAgo)

		// ── Loss Events ──────────────────────────────────────
		// Zone 3 red alerts → auto-loss events
		createLossEvent(app, lossEventsColl, z3.Id, "drying", "mold",
			0.8, 60.00, "humidity", false, now.Add(-30*time.Minute))

		createLossEvent(app, lossEventsColl, z3.Id, "drying", "case_hardening",
			0.5, 37.50, "temperature", false, now.Add(-15*time.Minute))

		createLossEvent(app, lossEventsColl, z3.Id, "drying", "re_wetting",
			0.2, 15.00, "rain", false, now)

		// Prevented loss from zone 4 (completed successfully)
		createLossEvent(app, lossEventsColl, z4.Id, "fermentation", "over_ferment",
			2.0, 150.00, "ph", true, now.Add(-120*time.Hour))

		createLossEvent(app, lossEventsColl, z4.Id, "drying", "mold",
			1.5, 112.50, "humidity", true, now.Add(-100*time.Hour))

		return nil

	}, func(app core.App) error {
		// Down: remove all seeded records from the affected collections
		clearCollection(app, "loss_events")
		clearCollection(app, "alerts")
		clearCollection(app, "batch_readings")
		clearCollection(app, "batches")
		return nil
	})
}

func createReading(app core.App, coll *core.Collection, batchId string,
	ph, temp, weight, co2, humidity float64, rain bool, ts time.Time) {

	r := core.NewRecord(coll)
	r.Set("batch", batchId)
	r.Set("timestamp", ts)
	if ph > 0 {
		r.Set("ph", ph)
	}
	if temp > 0 {
		r.Set("temperature", temp)
	}
	if weight > 0 {
		r.Set("weight", weight)
	}
	if co2 > 0 {
		r.Set("co2", co2)
	}
	if humidity > 0 {
		r.Set("humidity", humidity)
	}
	if rain {
		r.Set("rainDetected", true)
	}
	_ = app.Save(r)
}

func createAlert(app core.App, coll *core.Collection, batchId string,
	alertType, severity, tier, message, sensor string,
	threshold, currentValue float64,
	processingStage, responseProtocol string,
	valueAtRisk float64, ts time.Time) {

	a := core.NewRecord(coll)
	a.Set("batch", batchId)
	a.Set("type", alertType)
	a.Set("severity", severity)
	a.Set("alertTier", tier)
	a.Set("message", message)
	a.Set("sensor", sensor)
	a.Set("threshold", threshold)
	a.Set("currentValue", currentValue)
	a.Set("processingStage", processingStage)
	a.Set("responseProtocol", responseProtocol)
	a.Set("valueAtRisk", valueAtRisk)
	a.Set("resolved", false)
	_ = app.Save(a)
}

func createLossEvent(app core.App, coll *core.Collection, batchId string,
	stage, category string, weightLostKg, valueLost float64,
	detectedBy string, prevented bool, ts time.Time) {

	le := core.NewRecord(coll)
	le.Set("batch", batchId)
	le.Set("processingStage", stage)
	le.Set("lossCategory", category)
	le.Set("weightLostKg", weightLostKg)
	le.Set("valueLost", valueLost)
	le.Set("detectedBy", detectedBy)
	le.Set("prevented", prevented)
	_ = app.Save(le)
}

func clearCollection(app core.App, name string) {
	coll, err := app.FindCollectionByNameOrId(name)
	if err != nil {
		return
	}
	records, _ := app.FindRecordsByFilter(coll, "1=1", "-created", 0, 0)
	for _, r := range records {
		_ = app.Delete(r)
	}
}
