// ─── Dashboard App — Model (State) ────────────────────────────
// Loss Reduction Monitor — primary focus on weight loss & defect alerts.

import type { SensorRecord, SensorReading, AlertRecord } from '@prime-my-brain/store';

// ─── Core Enums ───────────────────────────────────────────────
export type BatchStatus = 'active' | 'completed' | 'paused' | 'failed';
export type ProcessType = 'washed' | 'natural' | 'honey' | 'anaerobic';
export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low';

// ─── Loss Reduction Types ─────────────────────────────────────
export type ProcessingStage =
  | 'cherry_reception' | 'depulping' | 'fermentation'
  | 'washing' | 'drying' | 'stabilization' | 'hulling' | 'storage';

export type MonitoringPhase = 1 | 2 | 3;
export type AlertTier = 'green' | 'yellow' | 'red';

export type LossCategory =
  | 'mold' | 'over_ferment' | 'under_dry' | 'case_hardening'
  | 're_wetting' | 'insect' | 'OTA_risk' | 'cherry_souring'
  | 'physical_damage' | 'other';

export interface ResponseProtocol {
  alertTier: AlertTier;
  action: string;
  urgency: 'monitor' | 'act_soon' | 'act_now';
}

export interface BatchRecord {
  id: string;
  name: string;
  coffeeVariety?: string;
  processType: ProcessType;
  status: BatchStatus;
  processingStage: ProcessingStage;
  currentStage?: string;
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
}

export type FermentationPhase = 'phase1' | 'phase2' | 'phase3' | 'phase4' | 'complete';

export interface TriggeredRule {
  id: string;         // e.g. "W-01"
  status: 'pass' | 'warn' | 'critical';
  message: string;
}

// Feature 3 — Process Optimizer
export interface ProcessRecommendation {
  type: 'variety_process' | 'flavor_ph' | 'temp_duration' | 'seasonal';
  level: 'ideal' | 'acceptable' | 'caution';
  message: string;
  detail?: string;
}

// Feature 4 — Quality Predictor
export interface SimilarBatch {
  batchId: string;
  batchName: string;
  variety: string;
  processType: ProcessType;
  actualCuppingScore?: number;
  predictedScore?: number;
  similarityScore: number;        // 0–100
  fermentationHours?: number;
  stopPh?: number;
}

// Feature 5 — Recipe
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

// Mock RAG — a retrieved + grounded reference for a (new or analyzed) batch.
// Shape is stable across mock → real RAG; only its producer changes.
export interface RetrievedReference {
  recipeId?: string;
  query: { variety: string; processType: ProcessType; flavorProfile?: string };
  summary: string;                       // template-generated, citations inline
  suggestedParams: {
    targetPh?: number;
    fermentationHours?: number;
    ambientTempMin?: number;
    ambientTempMax?: number;
  };
  citations: { kind: 'recipe' | 'batch'; id: string; label: string; score: number }[];
  confidence: 'low' | 'medium' | 'high';
}

// Pitch Demo — in-app auto-play (read-only, never writes the DB).
// The controller drives this; views render from it.
export interface DemoState {
  active: boolean;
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
  // Extended analysis fields
  fermentationPhase?: FermentationPhase;
  phRateOfChange?: number;        // ΔpH/h (negative = dropping)
  tempAdjustedEta?: number;       // Arrhenius-corrected ETA in hours
  triggeredRules?: TriggeredRule[] | string;          // JSON string from PocketBase
  phasePh?: { min: number; max: number } | string;   // JSON string from PocketBase
  varietyFloor?: number;
  // Feature 3
  processRecommendations?: ProcessRecommendation[] | string;
  // Feature 4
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
  // Batch data
  batches: BatchRecord[];
  selectedBatchId: string | null;
  batchAnalysis: BatchAnalysis | null;
  analysisHistory: AnalysisHistoryEntry[];
  // Feature 5 — Recipes (secondary)
  recipes: Recipe[];
  // Mock RAG — retrieved reference
  retrievedReference: RetrievedReference | null;
  // Pitch Demo
  demo: DemoState;

  // Sensor data
  sensors: SensorRecord[];
  readings: SensorReading[];
  alerts: AlertRecord[];

  // Dashboard summary
  summary: DashboardSummary | null;

  // ── Loss Reduction ──
  lossSummary: LossSummary | null;
  lossEvents: LossEvent[];
  selectedStage: ProcessingStage | null;
  stageBreakdowns: StageLossBreakdown[];
  categoryBreakdowns: CategoryLossBreakdown[];

  // Filters
  batchStatusFilter: BatchStatus | 'all';
  batchProcessFilter: ProcessType | 'all';
  alertSeverityFilter: AlertSeverity | 'all';
  alertTierFilter: AlertTier | 'all';
  showAcknowledgedAlerts: boolean;

  // Loading & errors
  loading: boolean;
  error: string | null;

  // Pagination
  currentPage: number;
  totalRecords: number;
}

export const initialAppState: AppState = {
  batches: [],
  selectedBatchId: null,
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
  batchStatusFilter: 'all',
  batchProcessFilter: 'all',
  alertSeverityFilter: 'all',
  alertTierFilter: 'all',
  showAcknowledgedAlerts: false,
  loading: false,
  error: null,
  currentPage: 1,
  totalRecords: 0,
};
