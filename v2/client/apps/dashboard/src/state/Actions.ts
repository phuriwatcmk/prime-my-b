// ─── Dashboard App — Actions ──────────────────────────────────
// Actions are discriminated union types. Every state mutation is an action.

import type {
  SensorRecord, SensorReading, AlertRecord,
} from '@prime-my-brain/store';
import type {
  LotRecord, BatchAnalysis, AnalysisHistoryEntry, DashboardSummary,
  LotStatus, ProcessType, AlertSeverity, AlertTier, Recipe, RetrievedReference,
  LossSummary, LossEvent, StageLossBreakdown, CategoryLossBreakdown, ProcessingStage,
  LotCreationForm,
} from './Model';

// ─── Pitch Demo Actions ───────────────────────────────────────
export type DemoAction =
  | { type: 'demo/START'; payload?: { loop?: boolean } }
  | { type: 'demo/STOP' }
  | { type: 'demo/SET_STEP'; payload: { step: number; title: string; caption: string } }
  | { type: 'demo/OPEN_NEW_BATCH'; payload: { open: boolean } }
  | { type: 'demo/APPLY_AMBIENT'; payload: { value: boolean } }
  | { type: 'demo/SET_FORM'; payload: { form: Partial<{ name: string; variety: string; process: ProcessType }> } }
  | { type: 'demo/SET_LOOP'; payload: { loop: boolean } }
  | { type: 'demo/INCREMENT_LOOP' };

// ─── Lot Actions ──────────────────────────────────────────────
export type LotAction =
  | { type: 'lot/FETCH_START' }
  | { type: 'lot/FETCH_SUCCESS'; payload: { lots: LotRecord[] } }
  | { type: 'lot/FETCH_ERROR'; payload: { error: string } }
  | { type: 'lot/SELECT'; payload: { lotId: string } }
  | { type: 'lot/DESELECT' }
  | { type: 'lot/SET_STATUS_FILTER'; payload: { filter: LotStatus | 'all' } }
  | { type: 'lot/SET_PROCESS_FILTER'; payload: { filter: ProcessType | 'all' } }
  | { type: 'lot/UPDATE_SUCCESS'; payload: { lot: LotRecord } }
  | { type: 'lot/ADVANCE_STAGE'; payload: { lotId: string; fromStage: ProcessingStage; toStage: ProcessingStage; weightKg: number } }
  | { type: 'lot/REWORK'; payload: { lotId: string; fromStage: ProcessingStage; toStage: ProcessingStage; reason: string } }
  // ── Lot creation wizard ──
  | { type: 'lot/WIZARD_SET_STEP'; payload: { step: number } }
  | { type: 'lot/WIZARD_SET_FORM'; payload: { form: Partial<LotCreationForm> } }
  | { type: 'lot/WIZARD_RESET' };

// ─── Batch Analysis Actions ───────────────────────────────────
export type AnalysisAction =
  | { type: 'analysis/FETCH_SUCCESS'; payload: { analysis: BatchAnalysis } }
  | { type: 'analysis/HISTORY_FETCH_SUCCESS'; payload: { history: AnalysisHistoryEntry[] } }
  | { type: 'analysis/CLEAR' };

// ─── Sensor Actions ───────────────────────────────────────────
export type SensorAction =
  | { type: 'sensor/FETCH_START' }
  | { type: 'sensor/FETCH_SUCCESS'; payload: { sensors: SensorRecord[] } }
  | { type: 'sensor/FETCH_ERROR'; payload: { error: string } }
  | { type: 'sensor/SELECT'; payload: { sensorId: string } }
  | { type: 'sensor/DESELECT' };

// ─── Reading Actions ──────────────────────────────────────────
export type ReadingAction =
  | { type: 'reading/FETCH_START' }
  | { type: 'reading/FETCH_SUCCESS'; payload: { readings: SensorReading[]; total: number } }
  | { type: 'reading/FETCH_ERROR'; payload: { error: string } }
  | { type: 'reading/ADD_ONE'; payload: { reading: SensorReading } }
  | { type: 'reading/SET_PAGE'; payload: { page: number } };

// ─── Alert Actions ────────────────────────────────────────────
export type AlertAction =
  | { type: 'alert/FETCH_SUCCESS'; payload: { alerts: AlertRecord[] } }
  | { type: 'alert/RESOLVE'; payload: { alertId: string } }
  | { type: 'alert/SET_SEVERITY_FILTER'; payload: { filter: AlertSeverity | 'all' } }
  | { type: 'alert/SET_TIER_FILTER'; payload: { tier: AlertTier | 'all' } }
  | { type: 'alert/TOGGLE_SHOW_ACKNOWLEDGED'; payload: { show: boolean } };

// ─── Dashboard Summary Actions ────────────────────────────────
export type SummaryAction =
  | { type: 'summary/FETCH_SUCCESS'; payload: { summary: DashboardSummary } };

// ─── Recipe Actions (Feature 5) ───────────────────────────────
export type RecipeAction =
  | { type: 'recipe/FETCH_SUCCESS'; payload: { recipes: Recipe[] } }
  | { type: 'recipe/SAVE_SUCCESS'; payload: { recipe: Recipe } }
  | { type: 'recipe/RETRIEVE_SUCCESS'; payload: { reference: RetrievedReference | null } }
  | { type: 'recipe/RETRIEVE_CLEAR' };

// ─── Loss Reduction Actions ───────────────────────────────────
export type LossAction =
  | { type: 'loss/FETCH_SUMMARY_SUCCESS'; payload: { summary: LossSummary } }
  | { type: 'loss/FETCH_EVENTS_SUCCESS'; payload: { events: LossEvent[] } }
  | { type: 'loss/FETCH_STAGE_BREAKDOWN_SUCCESS'; payload: { breakdowns: StageLossBreakdown[] } }
  | { type: 'loss/FETCH_CATEGORY_BREAKDOWN_SUCCESS'; payload: { breakdowns: CategoryLossBreakdown[] } }
  | { type: 'loss/SELECT_STAGE'; payload: { stage: ProcessingStage | null } }
  | { type: 'loss/RECORD_EVENT'; payload: { event: LossEvent } };

// ─── Root Action Union ────────────────────────────────────────
export type AppAction =
  | LotAction
  | AnalysisAction
  | SensorAction
  | ReadingAction
  | AlertAction
  | SummaryAction
  | RecipeAction
  | LossAction
  | DemoAction
  | { type: 'ui/CLEAR_ERROR' }
  | { type: 'ui/RESET' }
  // ── Backward-compat batch/* actions (remove after Step 2) ──
  | { type: 'batch/FETCH_START' }
  | { type: 'batch/FETCH_SUCCESS'; payload: { batches: any[] } }
  | { type: 'batch/FETCH_ERROR'; payload: { error: string } }
  | { type: 'batch/SELECT'; payload: { batchId: string } }
  | { type: 'batch/DESELECT' }
  | { type: 'batch/SET_STATUS_FILTER'; payload: { filter: any } }
  | { type: 'batch/SET_PROCESS_FILTER'; payload: { filter: any } }
  | { type: 'batch/UPDATE_SUCCESS'; payload: { batch: any } };

// ─── Backward-compat ──────────────────────────────────────────
/** @deprecated Use LotAction */
export type BatchAction = LotAction;
