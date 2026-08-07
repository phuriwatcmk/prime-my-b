// ─── Dashboard App — Model (State) ────────────────────────────
// Loss Reduction Monitor — lot process tracker with weight loss & defect alerts.

import type { SensorRecord, SensorReading, AlertRecord } from '@prime-my-brain/store';

// ─── Core Enums ───────────────────────────────────────────────
export type LotStatus = 'active' | 'completed' | 'paused' | 'failed';
export type ProcessType = 'washed' | 'natural' | 'honey' | 'anaerobic';
export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low';

// ─── Loss Reduction Types ─────────────────────────────────────
export type ProcessingStage =
  | 'cherry_reception' | 'depulping' | 'fermentation'
  | 'washing' | 'drying' | 'stabilization' | 'hulling' | 'storage';

export const ALL_STAGES: ProcessingStage[] = [
  'cherry_reception', 'depulping', 'fermentation',
  'washing', 'drying', 'stabilization', 'hulling', 'storage',
];

export const STAGE_LABELS: Record<ProcessingStage, string> = {
  cherry_reception: 'Cherry Reception',
  depulping: 'Depulping',
  fermentation: 'Fermentation',
  washing: 'Washing',
  drying: 'Drying',
  stabilization: 'Stabilization',
  hulling: 'Hulling',
  storage: 'Storage',
};

export const DEFAULT_ENABLED_STAGES: Record<ProcessType, ProcessingStage[]> = {
  washed: ALL_STAGES,
  anaerobic: ALL_STAGES,
  natural: ['cherry_reception', 'drying', 'stabilization', 'hulling', 'storage'],
  honey: ['cherry_reception', 'depulping', 'drying', 'stabilization', 'hulling', 'storage'],
};

export type MonitoringPhase = 1 | 2 | 3;
export type AlertTier = 'green' | 'yellow' | 'red';

export type LossCategory =
  | 'mold' | 'over_ferment' | 'under_dry' | 'case_hardening'
  | 're_wetting' | 'insect' | 'OTA_risk' | 'cherry_souring'
  | 'physical_damage' | 'other';

export const LOSS_CATEGORY_LABELS: Record<LossCategory, string> = {
  mold: 'Mold Growth',
  over_ferment: 'Over-Fermentation',
  under_dry: 'Under-Drying',
  case_hardening: 'Case Hardening',
  re_wetting: 'Re-Wetting',
  insect: 'Insect Damage',
  OTA_risk: 'OTA Risk',
  cherry_souring: 'Cherry Souring',
  physical_damage: 'Physical Damage',
  other: 'Other',
};

export interface ResponseProtocol {
  alertTier: AlertTier;
  action: string;
  urgency: 'monitor' | 'act_soon' | 'act_now';
}

// ─── Rework tracking ──────────────────────────────────────────
export interface ReworkEntry {
  fromStage: ProcessingStage;
  toStage: ProcessingStage;
  reason: string;
  timestamp: string;
}

export interface LotRecord {
  id: string;
  name: string;
  coffeeVariety?: string;
  processType: ProcessType;
  status: LotStatus;
  processingStage: ProcessingStage;
  enabledStages?: ProcessingStage[];
  harvestDate?: string;
  latestPh?: number;
  latestTemp?: number;
  latestWeight?: number;
  latestCo2?: number;
  predictedScore?: number;
  actualCuppingScore?: number;
  targetFlavorProfile?: string;
  ambientTemp?: number;
  notes?: string;
  startedAt: string;
  endedAt?: string;
  created: string;
  updated: string;
  // ── Loss Reduction Fields ──
  initialWeightKg?: number;
  pricePerKg?: number;
  monitoringPhases?: MonitoringPhase;
  expectedYieldKg?: number;
  goodLossKg?: number;
  badLossKg?: number;
  lossValueEstimate?: number;
  humidityPercent?: number;
  rainDetected?: boolean;
  // ── Stage progression ──
  currentStage?: string;
  stageStartedAt?: string;
  reworkHistory?: ReworkEntry[];
}

// ─── Backward-compat aliases (remove after full migration) ────
/** @deprecated Use LotRecord */
export type BatchRecord = LotRecord;
/** @deprecated Use LotStatus */
export type BatchStatus = LotStatus;

// ─── Lot Creation Wizard ──────────────────────────────────────
export interface LotCreationForm {
  step: number;
  // Step 1 — Identity
  name: string;
  coffeeVariety: string;
  harvestDate: string;
  // Step 2 — Process
  processType: ProcessType;
  enabledStages: ProcessingStage[];
  initialWeightKg: number | '';
  pricePerKg: number | '';
  // Step 3 — Monitoring
  monitoringPhases: MonitoringPhase;
}

export const INITIAL_LOT_FORM: LotCreationForm = {
  step: 0,
  name: '',
  coffeeVariety: '',
  harvestDate: new Date().toISOString().split('T')[0],
  processType: 'washed',
  enabledStages: [...DEFAULT_ENABLED_STAGES.washed],
  initialWeightKg: '',
  pricePerKg: '',
  monitoringPhases: 1,
};

export type FermentationPhase = 'phase1' | 'phase2' | 'phase3' | 'phase4' | 'complete';

export interface TriggeredRule {
  id: string;
  status: 'pass' | 'warn' | 'critical';
  message: string;
}

export interface ProcessRecommendation {
  type: 'variety_process' | 'flavor_ph' | 'temp_duration' | 'seasonal';
  level: 'ideal' | 'acceptable' | 'caution';
  message: string;
  detail?: string;
}

export interface SimilarBatch {
  batchId: string;
  batchName: string;
  variety: string;
  processType: ProcessType;
  actualCuppingScore?: number;
  predictedScore?: number;
  similarityScore: number;
  fermentationHours?: number;
  stopPh?: number;
}

export interface Recipe {
  id: string;
  variety: string;
  processType: ProcessType;
  targetFlavorProfile?: string;
  targetPh?: number;
  fermentationHours?: number;
  ambientTempMin?: number;
  ambientTempMax?: number;
  avgCuppingScore?: number;
  batchCount?: number;
  notes?: string;
  lastUpdated?: string;
  created: string;
  updated: string;
}

export interface RetrievedReference {
  recipeId?: string;
  query: { variety: string; processType: ProcessType; flavorProfile?: string };
  summary: string;
  suggestedParams: {
    targetPh?: number;
    fermentationHours?: number;
    ambientTempMin?: number;
    ambientTempMax?: number;
  };
  citations: { kind: 'recipe' | 'batch'; id: string; label: string; score: number }[];
  confidence: 'low' | 'medium' | 'high';
}

export interface DemoState {
  active: boolean;
  loop: boolean;
  loopCount: number;
  step: number;
  totalSteps: number;
  title: string;
  caption: string;
  openNewBatch: boolean;
  applyAmbient: boolean;
  form: { name: string; variety: string; process: ProcessType };
}

export const initialDemoState: DemoState = {
  active: false,
  loop: false,
  loopCount: 0,
  step: 0,
  totalSteps: 6,
  title: '',
  caption: '',
  openNewBatch: false,
  applyAmbient: false,
  form: { name: '', variety: '', process: 'washed' },
};

export interface BatchAnalysis {
  id: string;
  batch: string;
  stage: string;
  stageNumber: number;
  totalStages: number;
  riskLevel: 'safe' | 'caution' | 'warning' | 'critical';
  predictedScore?: number;
  estimatedHoursRemaining?: number;
  recommendation: string;
  createdAt: string;
  fermentationPhase?: FermentationPhase;
  phRateOfChange?: number;
  tempAdjustedEta?: number;
  triggeredRules?: TriggeredRule[] | string;
  phasePh?: { min: number; max: number } | string;
  varietyFloor?: number;
  processRecommendations?: ProcessRecommendation[] | string;
  similarBatches?: SimilarBatch[] | string;
}

export type AnalysisHistoryEntry = BatchAnalysis & {
  originalAnalysisId?: string;
};

export interface DashboardSummary {
  activeBatches: number;
  completedBatches: number;
  unacknowledgedAlerts: number;
  avgPredictedScore?: number;
  recentAlerts: AlertRecord[];
  processByType: { processType: ProcessType; count: number }[];
}

// ─── Loss Types ────────────────────────────────────────────────

export interface LossEvent {
  id: string;
  batch: string;
  processingStage: ProcessingStage;
  lossCategory: LossCategory;
  weightLostKg: number;
  valueLost: number;
  detectedBy: string;
  prevented: boolean;
  alertId?: string;
  notes?: string;
  created: string;
}

export interface StageLossBreakdown {
  stage: ProcessingStage;
  stageLabel: string;
  initialWeightKg: number;
  expectedWeightKg: number;
  actualWeightKg: number;
  goodLossKg: number;
  badLossKg: number;
  badLossPercent: number;
  valueAtRisk: number;
}

export interface CategoryLossBreakdown {
  category: LossCategory;
  categoryLabel: string;
  weightKg: number;
  value: number;
  count: number;
  preventedCount: number;
}

export interface LossSummary {
  activeZones: number;
  totalCherryKg: number;
  goodLossKg: number;
  badLossKg: number;
  lossValueEstimate: number;
  lossPreventedKg: number;
  lossPreventedValue: number;
  sensorInvestment: number;
  roi: number;
  alertsByTier: { green: number; yellow: number; red: number };
  lossByStage: StageLossBreakdown[];
  lossByCategory: CategoryLossBreakdown[];
  recentAlerts: AlertRecord[];
  processByType: { processType: ProcessType; count: number }[];
}

// ─── App State ────────────────────────────────────────────────
export interface AppState {
  lots: LotRecord[];
  selectedLotId: string | null;
  batchAnalysis: BatchAnalysis | null;
  analysisHistory: AnalysisHistoryEntry[];
  recipes: Recipe[];
  retrievedReference: RetrievedReference | null;
  demo: DemoState;

  sensors: SensorRecord[];
  readings: SensorReading[];
  alerts: AlertRecord[];

  summary: DashboardSummary | null;

  lossSummary: LossSummary | null;
  lossEvents: LossEvent[];
  selectedStage: ProcessingStage | null;
  stageBreakdowns: StageLossBreakdown[];
  categoryBreakdowns: CategoryLossBreakdown[];

  lotStatusFilter: LotStatus | 'all';
  lotProcessFilter: ProcessType | 'all';
  alertSeverityFilter: AlertSeverity | 'all';
  alertTierFilter: AlertTier | 'all';
  showAcknowledgedAlerts: boolean;

  // ── Lot creation wizard ──
  lotCreationForm: LotCreationForm;

  loading: boolean;
  error: string | null;

  currentPage: number;
  totalRecords: number;
}

export const initialAppState: AppState = {
  lots: [],
  selectedLotId: null,
  batchAnalysis: null,
  analysisHistory: [],
  recipes: [],
  retrievedReference: null,
  demo: initialDemoState,
  sensors: [],
  readings: [],
  alerts: [],
  summary: null,
  lossSummary: null,
  lossEvents: [],
  selectedStage: null,
  stageBreakdowns: [],
  categoryBreakdowns: [],
  lotStatusFilter: 'all',
  lotProcessFilter: 'all',
  alertSeverityFilter: 'all',
  alertTierFilter: 'all',
  showAcknowledgedAlerts: false,
  lotCreationForm: { ...INITIAL_LOT_FORM },
  loading: false,
  error: null,
  currentPage: 1,
  totalRecords: 0,
};

// ─── Backward-compat for existing code ────────────────────────
// Keep old field names working via aliases on AppState
export const INITIAL_BATCHES: LotRecord[] = [];
