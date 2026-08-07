// ─── Dashboard App — Update (Pure Reducer) ────────────────────
// The Update function is a PURE function: (state, action) → newState

import type { AppState } from './Model';
import type { AppAction } from './Actions';
import { initialAppState, initialDemoState, INITIAL_LOT_FORM } from './Model';

export function update(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    // ── Lots ──
    case 'lot/FETCH_START':
      return { ...state, loading: true, error: null };

    case 'lot/FETCH_SUCCESS':
      return { ...state, lots: action.payload.lots, loading: false };

    case 'lot/FETCH_ERROR':
      return { ...state, loading: false, error: action.payload.error };

    case 'lot/SELECT':
      return { ...state, selectedLotId: action.payload.lotId };

    case 'lot/DESELECT':
      return { ...state, selectedLotId: null, batchAnalysis: null };

    case 'lot/SET_STATUS_FILTER':
      return { ...state, lotStatusFilter: action.payload.filter };

    case 'lot/SET_PROCESS_FILTER':
      return { ...state, lotProcessFilter: action.payload.filter };

    case 'lot/UPDATE_SUCCESS':
      return {
        ...state,
        lots: state.lots.map(l =>
          l.id === action.payload.lot.id ? action.payload.lot : l
        ),
      };

    case 'lot/ADVANCE_STAGE':
      return {
        ...state,
        lots: state.lots.map(l => {
          if (l.id !== action.payload.lotId) return l;
          return {
            ...l,
            processingStage: action.payload.toStage,
            latestWeight: action.payload.weightKg,
          };
        }),
      };

    case 'lot/REWORK':
      return {
        ...state,
        lots: state.lots.map(l => {
          if (l.id !== action.payload.lotId) return l;
          const reworkEntry = {
            fromStage: action.payload.fromStage,
            toStage: action.payload.toStage,
            reason: action.payload.reason,
            timestamp: new Date().toISOString(),
          };
          return {
            ...l,
            processingStage: action.payload.toStage,
            reworkHistory: [...(l.reworkHistory ?? []), reworkEntry],
          };
        }),
      };

    // ── Lot Creation Wizard ──
    case 'lot/WIZARD_SET_STEP':
      return {
        ...state,
        lotCreationForm: { ...state.lotCreationForm, step: action.payload.step },
      };

    case 'lot/WIZARD_SET_FORM':
      return {
        ...state,
        lotCreationForm: { ...state.lotCreationForm, ...action.payload.form },
      };

    case 'lot/WIZARD_RESET':
      return { ...state, lotCreationForm: { ...INITIAL_LOT_FORM } };

    // ── Analysis ──
    case 'analysis/FETCH_SUCCESS':
      return { ...state, batchAnalysis: action.payload.analysis };

    case 'analysis/CLEAR':
      return { ...state, batchAnalysis: null, analysisHistory: [] };

    case 'analysis/HISTORY_FETCH_SUCCESS':
      return { ...state, analysisHistory: action.payload.history };

    // ── Sensor ──
    case 'sensor/FETCH_START':
      return { ...state, loading: true, error: null };

    case 'sensor/FETCH_SUCCESS':
      return { ...state, sensors: action.payload.sensors, loading: false };

    case 'sensor/FETCH_ERROR':
      return { ...state, loading: false, error: action.payload.error };

    case 'sensor/SELECT':
      return { ...state, selectedLotId: action.payload.sensorId };

    case 'sensor/DESELECT':
      return { ...state, selectedLotId: null };

    // ── Reading ──
    case 'reading/FETCH_START':
      return { ...state, loading: true, error: null };

    case 'reading/FETCH_SUCCESS':
      return {
        ...state,
        readings: action.payload.readings,
        totalRecords: action.payload.total,
        loading: false,
      };

    case 'reading/FETCH_ERROR':
      return { ...state, loading: false, error: action.payload.error };

    case 'reading/ADD_ONE':
      return {
        ...state,
        readings: [action.payload.reading, ...state.readings],
        totalRecords: state.totalRecords + 1,
      };

    case 'reading/SET_PAGE':
      return { ...state, currentPage: action.payload.page };

    // ── Alert ──
    case 'alert/FETCH_SUCCESS':
      return { ...state, alerts: action.payload.alerts };

    case 'alert/RESOLVE':
      return {
        ...state,
        alerts: state.alerts.map((a) =>
          a.id === action.payload.alertId
            ? { ...a, resolved: true, resolvedAt: new Date().toISOString() }
            : a
        ),
      };

    case 'alert/SET_SEVERITY_FILTER':
      return { ...state, alertSeverityFilter: action.payload.filter };

    case 'alert/SET_TIER_FILTER':
      return { ...state, alertTierFilter: action.payload.tier };

    case 'alert/TOGGLE_SHOW_ACKNOWLEDGED':
      return { ...state, showAcknowledgedAlerts: action.payload.show };

    // ── Summary ──
    case 'summary/FETCH_SUCCESS':
      return { ...state, summary: action.payload.summary };

    // ── Recipes ──
    case 'recipe/FETCH_SUCCESS':
      return { ...state, recipes: action.payload.recipes };

    case 'recipe/SAVE_SUCCESS':
      return {
        ...state,
        recipes: state.recipes.some(r => r.id === action.payload.recipe.id)
          ? state.recipes.map(r => r.id === action.payload.recipe.id ? action.payload.recipe : r)
          : [action.payload.recipe, ...state.recipes],
      };

    case 'recipe/RETRIEVE_SUCCESS':
      return { ...state, retrievedReference: action.payload.reference };

    case 'recipe/RETRIEVE_CLEAR':
      return { ...state, retrievedReference: null };

    // ── Loss ──
    case 'loss/FETCH_SUMMARY_SUCCESS':
      return { ...state, lossSummary: action.payload.summary };

    case 'loss/FETCH_EVENTS_SUCCESS':
      return { ...state, lossEvents: action.payload.events };

    case 'loss/FETCH_STAGE_BREAKDOWN_SUCCESS':
      return { ...state, stageBreakdowns: action.payload.breakdowns };

    case 'loss/FETCH_CATEGORY_BREAKDOWN_SUCCESS':
      return { ...state, categoryBreakdowns: action.payload.breakdowns };

    case 'loss/SELECT_STAGE':
      return { ...state, selectedStage: action.payload.stage };

    case 'loss/RECORD_EVENT':
      return {
        ...state,
        lossEvents: [action.payload.event, ...state.lossEvents],
      };

    // ── Pitch Demo ──
    case 'demo/START':
      return {
        ...state,
        demo: {
          ...initialDemoState,
          active: true,
          loop: action.payload?.loop ?? false,
          loopCount: action.payload?.loop ? 1 : 0,
        },
      };

    case 'demo/STOP':
      return { ...state, demo: { ...initialDemoState } };

    case 'demo/SET_LOOP':
      return { ...state, demo: { ...state.demo, loop: action.payload.loop } };

    case 'demo/INCREMENT_LOOP':
      return { ...state, demo: { ...state.demo, loopCount: state.demo.loopCount + 1 } };

    case 'demo/SET_STEP':
      return {
        ...state,
        demo: {
          ...state.demo,
          step: action.payload.step,
          title: action.payload.title,
          caption: action.payload.caption,
        },
      };

    case 'demo/OPEN_NEW_BATCH':
      return { ...state, demo: { ...state.demo, openNewBatch: action.payload.open } };

    case 'demo/APPLY_AMBIENT':
      return { ...state, demo: { ...state.demo, applyAmbient: action.payload.value } };

    case 'demo/SET_FORM':
      return {
        ...state,
        demo: { ...state.demo, form: { ...state.demo.form, ...action.payload.form } },
      };

    // ── General UI ──
    case 'ui/CLEAR_ERROR':
      return { ...state, error: null };

    case 'ui/RESET':
      return initialAppState;

    // ── Backward-compat: batch/* → lot/* ──
    case 'batch/FETCH_START':
      return { ...state, loading: true, error: null };
    case 'batch/FETCH_SUCCESS':
      return { ...state, lots: action.payload.batches ?? [], loading: false };
    case 'batch/FETCH_ERROR':
      return { ...state, loading: false, error: action.payload.error };
    case 'batch/SELECT':
      return { ...state, selectedLotId: action.payload.batchId };
    case 'batch/DESELECT':
      return { ...state, selectedLotId: null, batchAnalysis: null };
    case 'batch/SET_STATUS_FILTER':
      return { ...state, lotStatusFilter: action.payload.filter };
    case 'batch/SET_PROCESS_FILTER':
      return { ...state, lotProcessFilter: action.payload.filter };
    case 'batch/UPDATE_SUCCESS':
      return {
        ...state,
        lots: state.lots.map(l =>
          l.id === action.payload.batch.id ? action.payload.batch : l
        ),
      };

    default:
      return state;
  }
}
