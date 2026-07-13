package migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

// ═══════════════════════════════════════════════════════════════
// Loss Reduction — add loss-centric fields + loss_events collection
// ═══════════════════════════════════════════════════════════════
//
// Fields added to batches:
//   initialWeightKg, pricePerKg, processingStage, monitoringPhases,
//   expectedYieldKg, goodLossKg, badLossKg, lossValueEstimate,
//   humidityPercent, rainDetected
//
// Fields added to alerts:
//   processingStage, responseProtocol, valueAtRisk, alertTier
//
// New collection: loss_events

var processingStageValues = []string{
	"cherry_reception", "depulping", "fermentation",
	"washing", "drying", "stabilization", "hulling", "storage",
}

var lossCategoryValues = []string{
	"mold", "over_ferment", "under_dry", "case_hardening",
	"re_wetting", "insect", "OTA_risk", "cherry_souring",
	"physical_damage", "other",
}

func init() {
	m.Register(func(app core.App) error {

		// ── 1. Add fields to batches ─────────────────────────
		batches, err := app.FindCollectionByNameOrId("batches")
		if err != nil {
			return err
		}

		batches.Fields.Add(
			&core.NumberField{Name: "initialWeightKg"},
			&core.NumberField{Name: "pricePerKg"},
			&core.SelectField{
				Name:   "processingStage",
				Values: processingStageValues,
			},
			&core.NumberField{Name: "monitoringPhases"},
			&core.NumberField{Name: "expectedYieldKg"},
			&core.NumberField{Name: "goodLossKg"},
			&core.NumberField{Name: "badLossKg"},
			&core.NumberField{Name: "lossValueEstimate"},
			&core.NumberField{Name: "humidityPercent"},
			&core.BoolField{Name: "rainDetected"},
		)

		if err := app.Save(batches); err != nil {
			return err
		}

		// ── 2. Add fields to alerts ─────────────────────────
		alerts, err := app.FindCollectionByNameOrId("alerts")
		if err != nil {
			return err
		}

		alerts.Fields.Add(
			&core.TextField{Name: "processingStage"},
			&core.TextField{Name: "responseProtocol"},
			&core.NumberField{Name: "valueAtRisk"},
			&core.SelectField{
				Name:   "alertTier",
				Values: []string{"green", "yellow", "red"},
			},
		)

		if err := app.Save(alerts); err != nil {
			return err
		}

		// ── 3. Create loss_events collection ────────────────
		lossEvents := core.NewCollection(core.CollectionTypeBase, "loss_events")

		lossEvents.Fields = core.NewFieldsList(
			&core.RelationField{
				Name:         "batch",
				Required:     true,
				CollectionId: batches.Id,
			},
			&core.SelectField{
				Name:     "processingStage",
				Required: true,
				Values:   processingStageValues,
			},
			&core.SelectField{
				Name:     "lossCategory",
				Required: true,
				Values:   lossCategoryValues,
			},
			&core.NumberField{Name: "weightLostKg"},
			&core.NumberField{Name: "valueLost"},
			&core.TextField{Name: "detectedBy"},
			&core.BoolField{Name: "prevented"},
			&core.TextField{Name: "alertId"},
			&core.TextField{Name: "notes"},
			// autodate
			&core.AutodateField{Name: "created", OnCreate: true, OnUpdate: false},
			&core.AutodateField{Name: "updated", OnCreate: true, OnUpdate: true},
		)

		publicRule := ""
		authRule := "@request.auth.id != ''"

		lossEvents.ListRule = &publicRule
		lossEvents.ViewRule = &publicRule
		lossEvents.CreateRule = &publicRule
		lossEvents.UpdateRule = &publicRule
		lossEvents.DeleteRule = &authRule

		if err := app.Save(lossEvents); err != nil {
			return err
		}

		return nil

	}, func(app core.App) error {
		// Down: remove added fields from batches and alerts, delete loss_events
		coll, err := app.FindCollectionByNameOrId("loss_events")
		if err == nil {
			if err := app.Delete(coll); err != nil {
				return err
			}
		}
		return nil
	})
}
