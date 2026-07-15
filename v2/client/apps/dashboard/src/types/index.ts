// ─── Dashboard App — Types ────────────────────────────────────
// Re-export state types from Elm Architecture modules

export type {
  AppState, LotRecord, BatchRecord, BatchAnalysis, DashboardSummary,
  LotStatus, BatchStatus, ProcessType, AlertSeverity, AlertTier,
  ProcessingStage, MonitoringPhase, LossCategory, LossEvent,
  StageLossBreakdown, CategoryLossBreakdown, LossSummary,
  LotCreationForm, ReworkEntry,
} from '../state/Model';
export type { AppAction } from '../state/Actions';
