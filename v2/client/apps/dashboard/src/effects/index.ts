// ─── Dashboard App — Effects (Side Effects) ───────────────────
// Effects handle all async operations (PocketBase calls, etc.)
// All PocketBase CRUD is here — views and reducers never touch PB directly.

import { pb } from '../lib/pb';
import type { AppAction } from '../state/Actions';
import type {
  LotRecord, BatchAnalysis, AnalysisHistoryEntry, DashboardSummary, ProcessType,
  FermentationPhase, TriggeredRule, ProcessRecommendation, SimilarBatch, Recipe,
  LossSummary, LossEvent, ProcessingStage, MonitoringPhase,
} from '../state/Model';
import { DEFAULT_ENABLED_STAGES, ALL_STAGES } from '../state/Model';
import type { AlertRecord } from '@prime-my-brain/store';
import { notifications } from '@mantine/notifications';
import { buildRetrievedReference, type RetrievalQuery } from './recipeRetrieval';
import { classifyLoss, expectedWeightAtStage } from './lossEngine';

// ═══════════════════════════════════════════════════════════════
// Fermentation Rule Engine
// ═══════════════════════════════════════════════════════════════

// Variety-specific pH targets and floors (Washed process)
const VARIETY_PH: Record<string, { optimal: number; floor: number }> = {
  typica:       { optimal: 4.2, floor: 3.8 },
  'chiang mai 80': { optimal: 4.3, floor: 3.9 },
  'cm80':       { optimal: 4.3, floor: 3.9 },
  sl28:         { optimal: 4.1, floor: 3.7 },
  sl34:         { optimal: 4.1, floor: 3.7 },
  geisha:       { optimal: 4.4, floor: 4.0 },
  caturra:      { optimal: 4.2, floor: 3.8 },
  catuai:       { optimal: 4.2, floor: 3.8 },
  robusta:      { optimal: 4.2, floor: 3.8 },
};

// Washed process phase boundaries (pH ranges)
const WASHED_PHASES: { phase: FermentationPhase; label: string; phMin: number; phMax: number }[] = [
  { phase: 'phase1', label: 'Initial Breakdown',    phMin: 5.5, phMax: 6.5 },
  { phase: 'phase2', label: 'Primary Fermentation', phMin: 4.8, phMax: 5.5 },
  { phase: 'phase3', label: 'Active Acid Drop',     phMin: 4.2, phMax: 4.8 },
  { phase: 'phase4', label: 'Finish Zone',          phMin: 3.7, phMax: 4.2 },
];

// Arrhenius-based temperature rate multiplier (baseline 26°C)
function tempRateMultiplier(tankTemp: number): number {
  // Q10 approximation: +3°C ≈ +15% rate
  const delta = tankTemp - 26;
  return Math.pow(1.05, delta / 1.0); // ~5% per degree
}

// ΔpH/h from last N readings (sorted newest first)
function computePhRate(readings: { ph?: number | null; timestamp: string }[]): number | null {
  const validReadings = readings
    .filter(r => r.ph != null)
    .slice(0, 6); // last 6 readings
  if (validReadings.length < 2) return null;
  const newest = validReadings[0];
  const oldest = validReadings[validReadings.length - 1];
  const deltaPh = (newest.ph ?? 0) - (oldest.ph ?? 0);
  const deltaHours =
    (new Date(newest.timestamp).getTime() - new Date(oldest.timestamp).getTime()) / 3_600_000;
  if (deltaHours < 0.01) return null;
  return deltaPh / deltaHours;
}

// Classify fermentation phase from current pH
function classifyPhase(ph: number): FermentationPhase {
  for (const p of WASHED_PHASES) {
    if (ph >= p.phMin && ph <= p.phMax) return p.phase;
  }
  if (ph > 6.5) return 'phase1';
  return 'complete';
}

// Run decision rules and return triggered list
function runRules(opts: {
  process: ProcessType;
  ph: number;
  tankTemp: number;
  ambientTemp: number;
  co2Ppm: number | null;
  phRatePerHour: number | null;
  elapsedHours: number;
  varietyFloor: number;
  varietyOptimal: number;
}): TriggeredRule[] {
  const rules: TriggeredRule[] = [];
  const {
    process, ph, tankTemp, ambientTemp, co2Ppm,
    phRatePerHour, elapsedHours, varietyFloor, varietyOptimal,
  } = opts;

  if (process === 'washed' || process === 'anaerobic') {
    // W-01 / A-03: pH drop rate too fast
    const baselineRate = 0.08; // pH/h
    if (phRatePerHour != null && phRatePerHour < -(baselineRate * 1.8)) {
      rules.push({ id: 'W-01', status: 'critical', message: `pH dropping ${Math.abs(phRatePerHour).toFixed(3)} pH/h — over-fermentation risk` });
    } else if (phRatePerHour != null) {
      rules.push({ id: 'W-01', status: 'pass', message: `pH rate ${phRatePerHour.toFixed(3)} pH/h — within normal range` });
    }

    // W-02: pH floor breach
    if (ph < varietyFloor) {
      rules.push({ id: 'W-02', status: 'critical', message: `pH ${ph.toFixed(2)} below floor ${varietyFloor} — over-fermented` });
    } else {
      rules.push({ id: 'W-02', status: 'pass', message: `pH ${ph.toFixed(2)} above variety floor ${varietyFloor}` });
    }

    // W-03: approaching target
    if (ph <= varietyOptimal + 0.3 && ph > varietyOptimal) {
      rules.push({ id: 'W-03', status: 'warn', message: `pH ${ph.toFixed(2)} — approaching target ${varietyOptimal}. Prepare to stop` });
    }

    // W-04: tank temp too high
    if (tankTemp > 30) {
      rules.push({ id: 'W-04', status: 'critical', message: `Tank ${tankTemp.toFixed(1)}°C — fermentation rate elevated, off-flavor risk` });
    } else if (tankTemp > 28) {
      rules.push({ id: 'W-04', status: 'warn', message: `Tank ${tankTemp.toFixed(1)}°C — slightly elevated, monitor closely` });
    } else {
      rules.push({ id: 'W-04', status: 'pass', message: `Tank temp ${tankTemp.toFixed(1)}°C — within optimal range` });
    }

    // W-05: temp too low → risk of undesirable bacteria if too slow
    if (tankTemp < 18 && elapsedHours > 24 && ph > 5.5) {
      rules.push({ id: 'W-05', status: 'warn', message: `Tank ${tankTemp.toFixed(1)}°C — fermentation stalling, undesirable bacteria risk` });
    }

    // W-06: stalled fermentation
    if (phRatePerHour != null && Math.abs(phRatePerHour) < 0.02 && elapsedHours > 12 && ph > 5.0) {
      rules.push({ id: 'W-06', status: 'warn', message: `ΔpH/h ${phRatePerHour.toFixed(3)} — fermentation stalled, check temp & mucilage cleanliness` });
    } else if (phRatePerHour != null) {
      rules.push({ id: 'W-06', status: 'pass', message: `Fermentation active (ΔpH/h ${phRatePerHour.toFixed(3)})` });
    }
  }

  if (process === 'natural') {
    // N-01: humidity mold risk
    if (ambientTemp > 32) {
      rules.push({ id: 'N-03', status: 'warn', message: `Ambient ${ambientTemp.toFixed(1)}°C — drying may be too fast, cracking risk` });
    } else {
      rules.push({ id: 'N-01', status: 'pass', message: `Ambient temp ${ambientTemp.toFixed(1)}°C — drying conditions acceptable` });
    }
  }

  if (process === 'honey') {
    if (ambientTemp > 32) {
      rules.push({ id: 'H-01', status: 'warn', message: `Ambient ${ambientTemp.toFixed(1)}°C — mucilage fermentation accelerating, monitor closely` });
    } else {
      rules.push({ id: 'H-01', status: 'pass', message: `Ambient temp ${ambientTemp.toFixed(1)}°C — honey process conditions acceptable` });
    }
  }

  if (process === 'anaerobic') {
    // A-01: CO2 purge
    if (co2Ppm != null && co2Ppm > 2000) {
      rules.push({ id: 'A-01', status: 'pass', message: `CO₂ ${co2Ppm} ppm — anaerobic purge established` });
    } else if (co2Ppm != null) {
      rules.push({ id: 'A-01', status: 'warn', message: `CO₂ ${co2Ppm} ppm — still purging O₂, wait before sealing` });
    }

    // A-02: pressure buildup warning
    if (co2Ppm != null && co2Ppm > 5000) {
      rules.push({ id: 'A-02', status: 'critical', message: `CO₂ ${co2Ppm} ppm — check pressure release valve immediately` });
    } else if (co2Ppm != null) {
      rules.push({ id: 'A-02', status: 'pass', message: `CO₂ ${co2Ppm} ppm — pressure within safe range` });
    }

    // A-05: anaerobic temp critical
    if (tankTemp > 30) {
      rules.push({ id: 'A-05', status: 'critical', message: `Tank ${tankTemp.toFixed(1)}°C — CRITICAL for anaerobic, undesirable fermentation risk` });
    } else {
      rules.push({ id: 'A-05', status: 'pass', message: `Tank ${tankTemp.toFixed(1)}°C — within anaerobic safe range` });
    }
  }

  return rules;
}

// ═══════════════════════════════════════════════════════════════
// Feature 3 — Process Optimizer
// ═══════════════════════════════════════════════════════════════

// Which processes are ideal / acceptable per variety
const VARIETY_PROCESS_COMPAT: Record<string, { ideal: ProcessType[]; acceptable: ProcessType[] }> = {
  typica:         { ideal: ['washed', 'honey'],    acceptable: ['natural', 'anaerobic'] },
  'chiang mai 80': { ideal: ['washed', 'honey'],   acceptable: ['natural', 'anaerobic'] },
  cm80:           { ideal: ['washed', 'honey'],    acceptable: ['natural', 'anaerobic'] },
  sl28:           { ideal: ['washed', 'anaerobic'], acceptable: ['honey'] },
  sl34:           { ideal: ['washed', 'anaerobic'], acceptable: ['honey'] },
  geisha:         { ideal: ['washed', 'anaerobic'], acceptable: ['honey', 'natural'] },
  caturra:        { ideal: ['washed', 'natural'],   acceptable: ['honey'] },
  catuai:         { ideal: ['washed', 'natural'],   acceptable: ['honey'] },
  robusta:        { ideal: ['natural', 'honey'],    acceptable: ['washed'] },
};

// Flavor profile → target pH range + recommended process
const FLAVOR_PH_MAP: Record<string, { targetPh: number; phRange: [number, number]; bestProcess: ProcessType[] }> = {
  'bright acidity':  { targetPh: 4.05, phRange: [3.9, 4.2],  bestProcess: ['washed', 'anaerobic'] },
  'fruity':          { targetPh: 4.35, phRange: [4.2, 4.5],  bestProcess: ['natural', 'anaerobic'] },
  'floral':          { targetPh: 4.25, phRange: [4.1, 4.4],  bestProcess: ['anaerobic', 'honey'] },
  'chocolate':       { targetPh: 4.15, phRange: [4.0, 4.3],  bestProcess: ['honey', 'washed'] },
  'caramel':         { targetPh: 4.20, phRange: [4.1, 4.35], bestProcess: ['honey', 'natural'] },
  'wine':            { targetPh: 4.40, phRange: [4.3, 4.6],  bestProcess: ['natural', 'anaerobic'] },
  'clean':           { targetPh: 4.10, phRange: [3.95, 4.25], bestProcess: ['washed'] },
  'fermented':       { targetPh: 4.45, phRange: [4.3, 4.6],  bestProcess: ['anaerobic', 'natural'] },
};

// Recommended fermentation duration by process + ambient temp
function recommendedHours(process: ProcessType, ambientTemp: number): { min: number; max: number } {
  const base: Record<ProcessType, { min: number; max: number }> = {
    washed:    { min: 24, max: 48 },
    natural:   { min: 96, max: 240 },
    honey:     { min: 48, max: 120 },
    anaerobic: { min: 36, max: 96 },
  };
  const b = base[process];
  // Warmer = faster: scale by inverse of temp multiplier
  const scale = 1 / tempRateMultiplier(ambientTemp);
  return {
    min: Math.round(b.min * scale),
    max: Math.round(b.max * scale),
  };
}

function computeProcessOptimizer(opts: {
  variety: string;
  process: ProcessType;
  flavorProfile: string;
  ambientTemp: number;
}): ProcessRecommendation[] {
  const recs: ProcessRecommendation[] = [];
  const { variety, process, flavorProfile, ambientTemp } = opts;
  const varietyKey = variety.toLowerCase().trim();

  // Variety × Process compatibility
  const compat = VARIETY_PROCESS_COMPAT[varietyKey];
  if (compat) {
    if (compat.ideal.includes(process)) {
      recs.push({
        type: 'variety_process',
        level: 'ideal',
        message: `${variety} × ${process} — ideal combination`,
        detail: `Ideal processes for ${variety}: ${compat.ideal.join(', ')}`,
      });
    } else if (compat.acceptable.includes(process)) {
      recs.push({
        type: 'variety_process',
        level: 'acceptable',
        message: `${variety} × ${process} — acceptable, not optimal`,
        detail: `Ideal processes for ${variety}: ${compat.ideal.join(', ')}. Consider switching for better cup quality.`,
      });
    } else {
      recs.push({
        type: 'variety_process',
        level: 'caution',
        message: `${variety} × ${process} — not recommended`,
        detail: `Ideal processes for ${variety}: ${compat.ideal.join(', ')}`,
      });
    }
  }

  // Flavor profile → pH + process alignment
  const flavorKey = flavorProfile.toLowerCase().trim();
  const flavorMatch = Object.entries(FLAVOR_PH_MAP).find(([k]) => flavorKey.includes(k));
  if (flavorMatch) {
    const [flavorName, flavorData] = flavorMatch;
    const targetMsg = `Target pH ${flavorData.phRange[0]}–${flavorData.phRange[1]} for ${flavorName} profile`;
    const processFit = flavorData.bestProcess.includes(process);
    recs.push({
      type: 'flavor_ph',
      level: processFit ? 'ideal' : 'acceptable',
      message: processFit
        ? `${process} process suits "${flavorName}" flavor target`
        : `"${flavorName}" flavor is better achieved with ${flavorData.bestProcess.join(' or ')}`,
      detail: targetMsg,
    });
  }

  // Temperature-based duration recommendation
  const duration = recommendedHours(process, ambientTemp);
  const tempNote = ambientTemp > 28
    ? `High ambient temp (${ambientTemp.toFixed(1)}°C) — fermentation faster, target ${duration.min}–${duration.max}h`
    : ambientTemp < 20
    ? `Low ambient temp (${ambientTemp.toFixed(1)}°C) — fermentation slower, target ${duration.min}–${duration.max}h`
    : `Ambient ${ambientTemp.toFixed(1)}°C — target fermentation window ${duration.min}–${duration.max}h`;

  recs.push({
    type: 'temp_duration',
    level: ambientTemp > 30 ? 'caution' : 'ideal',
    message: tempNote,
    detail: `Baseline (26°C) for ${process}: ${Object.values({ washed: '24–48h', natural: '96–240h', honey: '48–120h', anaerobic: '36–96h' })[['washed', 'natural', 'honey', 'anaerobic'].indexOf(process)]}`,
  });

  return recs;
}

// ═══════════════════════════════════════════════════════════════
// Feature 4 — Batch Similarity Scoring
// ═══════════════════════════════════════════════════════════════

function computeSimilarityScore(
  target: { variety: string; process: ProcessType; elapsedHours: number; finalPh: number },
  candidate: LotRecord,
): number {
  let score = 0;

  // Variety match (40 pts)
  if ((candidate.coffeeVariety ?? '').toLowerCase() === target.variety.toLowerCase()) score += 40;

  // Process match (30 pts)
  if (candidate.processType === target.process) score += 30;

  // Fermentation duration similarity (20 pts) — within 20%
  if (candidate.endedAt && candidate.startedAt) {
    const candidateHours = (new Date(candidate.endedAt).getTime() - new Date(candidate.startedAt).getTime()) / 3_600_000;
    const durationDiff = Math.abs(candidateHours - target.elapsedHours) / Math.max(target.elapsedHours, 1);
    score += Math.max(0, 20 - durationDiff * 100);
  }

  // Stop pH similarity (10 pts) — within 0.5 pH
  if (candidate.latestPh != null) {
    const phDiff = Math.abs(candidate.latestPh - target.finalPh);
    score += Math.max(0, 10 - phDiff * 20);
  }

  return Math.round(Math.min(100, score));
}

// ═══════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════

function computeSummary(lots: LotRecord[], alerts: AlertRecord[]): DashboardSummary {
  const activeBatches = lots.filter(b => b.status === 'active').length;
  const completedBatches = lots.filter(b => b.status === 'completed').length;
  const unacknowledgedAlerts = alerts.filter(a => !a.resolved).length;
  const scored = lots.filter(b => b.predictedScore != null);
  const avgPredictedScore = scored.length > 0
    ? scored.reduce((sum, b) => sum + (b.predictedScore ?? 0), 0) / scored.length
    : undefined;

  const processMap = new Map<ProcessType, number>();
  lots.forEach(b => {
    processMap.set(b.processType, (processMap.get(b.processType) ?? 0) + 1);
  });
  const processByType = Array.from(processMap.entries()).map(([processType, count]) => ({ processType, count }));

  return {
    activeBatches,
    completedBatches,
    unacknowledgedAlerts,
    avgPredictedScore,
    recentAlerts: alerts.filter(a => !a.resolved).slice(0, 5) as any[],
    processByType,
  };
}

function notifySuccess(title: string, message?: string) {
  notifications.show({ title, message, color: 'green', autoClose: 3000 });
}

function notifyError(title: string) {
  notifications.show({ title, message: '', color: 'red', autoClose: 4000 });
}

// ═══════════════════════════════════════════════════════════════
// Effects Factory
// ═══════════════════════════════════════════════════════════════

export function createEffects(dispatch: (action: AppAction) => void) {
  const fx = {

    // ── Fetch dashboard summary (uses custom API + fallback) ──
    fetchSummary: async (): Promise<void> => {
      try {
        const resp = await fetch(`${pb.baseURL}/api/custom/dashboard/summary`);
        if (resp.ok) {
          const summary = await resp.json() as DashboardSummary;
          dispatch({ type: 'summary/FETCH_SUCCESS', payload: { summary } });
          return;
        }
      } catch {
        // fallback to client-side computation below
      }

      try {
        const [lots, alerts] = await Promise.all([
          pb.collection('batches').getFullList({ sort: '-startedAt' }) as unknown as Promise<LotRecord[]>,
          pb.collection('alerts').getFullList({ sort: '-created' }) as unknown as Promise<AlertRecord[]>,
        ]);
        const summary = computeSummary(lots, alerts);
        dispatch({ type: 'summary/FETCH_SUCCESS', payload: { summary } });
        dispatch({ type: 'lot/FETCH_SUCCESS', payload: { lots } });
        dispatch({ type: 'alert/FETCH_SUCCESS', payload: { alerts } });
      } catch {
        // graceful degradation
      }
    },

    // ── Lot CRUD ──────────────────────────────────────────────────

    fetchLots: async (): Promise<LotRecord[]> => {
      dispatch({ type: 'lot/FETCH_START' });
      try {
        const lots = await pb.collection('batches').getFullList({
          sort: '-startedAt',
        }) as unknown as LotRecord[];
        dispatch({ type: 'lot/FETCH_SUCCESS', payload: { lots } });
        return lots;
      } catch (_error) {
        const now = new Date().toISOString();
        const mockLots: LotRecord[] = [
          { id: 'z1', name: 'CM80 Lot 1 — Washed', coffeeVariety: 'Chiang Mai 80', processType: 'washed', status: 'active', processingStage: 'fermentation', enabledStages: ['cherry_reception','depulping','fermentation','washing','drying','stabilization','hulling','storage'], monitoringPhases: 1, initialWeightKg: 100, pricePerKg: 4.50, latestPh: 4.35, latestTemp: 22.5, latestWeight: 41.0, latestCo2: 30, goodLossKg: 59.0, badLossKg: 0.0, lossValueEstimate: 0, startedAt: new Date(Date.now() - 172800000).toISOString(), created: now, updated: now },
          { id: 'z2', name: 'Catuai Lot 3 — Natural', coffeeVariety: 'Catuai', processType: 'natural', status: 'active', processingStage: 'drying', enabledStages: ['cherry_reception','drying','stabilization','hulling','storage'], monitoringPhases: 1, initialWeightKg: 200, pricePerKg: 5.20, latestTemp: 38.0, latestWeight: 42.0, humidityPercent: 72, goodLossKg: 158.0, badLossKg: 0.0, lossValueEstimate: 0, startedAt: new Date(Date.now() - 172800000).toISOString(), created: now, updated: now },
          { id: 'z3', name: 'Geisha Lot 7 — Red Honey', coffeeVariety: 'Geisha', processType: 'honey', status: 'active', processingStage: 'drying', enabledStages: ['cherry_reception','depulping','drying','stabilization','hulling','storage'], monitoringPhases: 1, initialWeightKg: 50, pricePerKg: 15.00, latestTemp: 42.0, latestWeight: 11.5, humidityPercent: 78, rainDetected: true, goodLossKg: 38.5, badLossKg: 1.5, lossValueEstimate: 11.25, startedAt: new Date(Date.now() - 86400000).toISOString(), created: now, updated: now },
          { id: 'z4', name: 'Typica Lot 2 — Washed', coffeeVariety: 'Typica', processType: 'washed', status: 'completed', processingStage: 'storage', enabledStages: ['cherry_reception','depulping','fermentation','washing','drying','stabilization','hulling','storage'], monitoringPhases: 2, initialWeightKg: 150, pricePerKg: 5.00, latestPh: 4.10, latestTemp: 23.0, latestWeight: 22.5, humidityPercent: 52, goodLossKg: 127.5, badLossKg: 0.0, lossValueEstimate: 0, startedAt: new Date(Date.now() - 518400000).toISOString(), endedAt: new Date(Date.now() - 345600000).toISOString(), created: now, updated: now },
          { id: 'z5', name: 'SL28 Lot 4 — Cherries', coffeeVariety: 'SL28', processType: 'washed', status: 'active', processingStage: 'cherry_reception', enabledStages: ['cherry_reception','depulping','fermentation','washing','drying','stabilization','hulling','storage'], monitoringPhases: 1, initialWeightKg: 80, pricePerKg: 4.80, latestTemp: 24.0, latestWeight: 74.0, goodLossKg: 6.0, badLossKg: 0.0, lossValueEstimate: 0, startedAt: new Date(Date.now() - 7200000).toISOString(), created: now, updated: now },
        ];
        dispatch({ type: 'lot/FETCH_SUCCESS', payload: { lots: mockLots } });
        return mockLots;
      }
    },

    fetchLot: async (lotId: string): Promise<LotRecord | null> => {
      try {
        return await pb.collection('batches').getOne(lotId) as unknown as LotRecord;
      } catch {
        return null;
      }
    },

    createLot: async (data: {
      name: string;
      coffeeVariety?: string;
      processType: 'washed' | 'natural' | 'honey' | 'anaerobic';
      enabledStages: ProcessingStage[];
      initialWeightKg?: number;
      pricePerKg?: number;
      monitoringPhases?: MonitoringPhase;
      harvestDate?: string;
      targetFlavorProfile?: string;
      ambientTemp?: number;
      notes?: string;
    }): Promise<LotRecord | null> => {
      try {
        const lot = await pb.collection('batches').create({
          name: data.name,
          coffeeVariety: data.coffeeVariety ?? '',
          processType: data.processType,
          status: 'active',
          processingStage: data.enabledStages[0] ?? 'cherry_reception',
          monitoringPhases: data.monitoringPhases ?? 1,
          initialWeightKg: data.initialWeightKg ?? 0,
          pricePerKg: data.pricePerKg ?? 0,
          harvestDate: data.harvestDate ?? '',
          targetFlavorProfile: data.targetFlavorProfile ?? '',
          ambientTemp: data.ambientTemp ?? null,
          notes: data.notes ?? '',
          startedAt: new Date().toISOString(),
          latestPh: null,
          latestTemp: null,
          latestWeight: null,
          latestCo2: null,
        }) as unknown as LotRecord;

        notifySuccess('Lot created', `${data.name} is now active.`);

        await fx.fetchLots();
        await fx.fetchSummary();
        return lot;
      } catch (error) {
        notifyError('Failed to create lot');
        dispatch({ type: 'lot/FETCH_ERROR', payload: { error: (error as Error).message } });
        return null;
      }
    },

    updateLot: async (
      lotId: string,
      data: Pick<Partial<LotRecord>, 'name' | 'notes' | 'coffeeVariety' | 'targetFlavorProfile' | 'ambientTemp' | 'monitoringPhases' | 'initialWeightKg' | 'pricePerKg'>,
    ): Promise<LotRecord | null> => {
      try {
        const lot = await pb.collection('batches').update(lotId, data) as unknown as LotRecord;
        dispatch({ type: 'lot/UPDATE_SUCCESS', payload: { lot } });
        notifySuccess('Lot updated');
        await fx.fetchLots();
        await fx.fetchSummary();
        return lot;
      } catch (error) {
        notifyError('Failed to update lot');
        dispatch({ type: 'lot/FETCH_ERROR', payload: { error: (error as Error).message } });
        return null;
      }
    },

    advanceLotStage: async (
      lotId: string,
      fromStage: ProcessingStage,
      toStage: ProcessingStage,
      weightKg: number,
    ): Promise<void> => {
      try {
        await pb.collection('batches').update(lotId, {
          processingStage: toStage,
          latestWeight: weightKg,
          stageStartedAt: new Date().toISOString(),
        });
        dispatch({
          type: 'lot/ADVANCE_STAGE',
          payload: { lotId, fromStage, toStage, weightKg },
        });

        // Compute loss for the completed stage
        const lot = await fx.fetchLot(lotId);
        if (lot && lot.initialWeightKg && lot.initialWeightKg > 0) {
          const expected = expectedWeightAtStage(lot.initialWeightKg, fromStage, lot.processType);
          const { goodLossKg, badLossKg } = classifyLoss(weightKg, expected);
          if (goodLossKg > 0 || badLossKg > 0) {
            await pb.collection('batches').update(lotId, {
              goodLossKg: (lot.goodLossKg ?? 0) + goodLossKg,
              badLossKg: (lot.badLossKg ?? 0) + badLossKg,
              lossValueEstimate: lot.pricePerKg ? (lot.badLossKg ?? 0) + badLossKg * (lot.pricePerKg * 0.15) : 0,
            });
          }
        }

        notifySuccess('Stage completed', `Advanced to ${toStage.replace(/_/g, ' ')}.`);
        await fx.fetchLots();
        await fx.fetchAlerts();
        await fx.fetchSummary();
        await fx.fetchLossSummary();
      } catch (error) {
        notifyError('Failed to advance stage');
      }
    },

    reworkLot: async (
      lotId: string,
      fromStage: ProcessingStage,
      toStage: ProcessingStage,
      reason: string,
    ): Promise<void> => {
      try {
        await pb.collection('batches').update(lotId, {
          processingStage: toStage,
          stageStartedAt: new Date().toISOString(),
        });
        dispatch({
          type: 'lot/REWORK',
          payload: { lotId, fromStage, toStage, reason },
        });

        await fx.recordLossEvent({
          batchId: lotId,
          stage: fromStage,
          category: 'other',
          weightKg: 0,
          value: 0,
          notes: `Rework: ${fromStage} → ${toStage}. Reason: ${reason}`,
        });

        notifySuccess('Lot reworked', `Moved back to ${toStage.replace(/_/g, ' ')}.`);
        await fx.fetchLots();
        await fx.fetchSummary();
      } catch (error) {
        notifyError('Failed to rework lot');
      }
    },

    completeLot: async (lotId: string): Promise<void> => {
      try {
        await pb.collection('batches').update(lotId, {
          status: 'completed',
          endedAt: new Date().toISOString(),
        });
        notifySuccess('Lot completed');
        await fx.fetchLots();
        await fx.fetchSummary();
      } catch (error) {
        notifyError('Failed to complete lot');
      }
    },

    // ── Batch Readings ──────────────────────────────────────────

    fetchReadings: async (batchId: string, page = 1, perPage = 50): Promise<void> => {
      dispatch({ type: 'reading/FETCH_START' });
      try {
        const result = await pb.collection('batch_readings').getList(page, perPage, {
          filter: `batch="${batchId}"`,
          sort: '-timestamp',
        });
        dispatch({
          type: 'reading/FETCH_SUCCESS',
          payload: { readings: result.items as any, total: result.totalItems },
        });
      } catch (error) {
        dispatch({ type: 'reading/FETCH_ERROR', payload: { error: (error as Error).message } });
      }
    },

    addReading: async (batchId: string, data: {
      ph?: number;
      temperature?: number;
      weight?: number;
      co2?: number;
      humidity?: number;
      rainDetected?: boolean;
    }): Promise<void> => {
      try {
        const payload: Record<string, unknown> = {
          batch: batchId,
          timestamp: new Date().toISOString(),
        };
        if (data.ph != null) payload.ph = data.ph;
        if (data.temperature != null) payload.temperature = data.temperature;
        if (data.weight != null) payload.weight = data.weight;
        if (data.co2 != null) payload.co2 = data.co2;
        if (data.humidity != null) payload.humidity = data.humidity;
        if (data.rainDetected) payload.rainDetected = true;

        await pb.collection('batch_readings').create(payload);
        notifySuccess('Sensor reading recorded');

        // Compute loss if weight data is available
        if (data.weight != null && data.weight > 0) {
          await fx.computeLossFromReading(batchId, data.weight);
        }

        // Refresh readings + batch (server hook updates latest* fields)
        await fx.fetchReadings(batchId);
        await fx.fetchLots();
        await fx.fetchAlerts();
        await fx.fetchSummary();
        await fx.fetchLossSummary();
      } catch (error) {
        notifyError('Failed to record reading');
      }
    },

    // ── Alerts ──────────────────────────────────────────────────

    fetchAlerts: async (): Promise<AlertRecord[]> => {
      try {
        const alerts = await pb.collection('alerts').getFullList({ sort: '-created' });
        dispatch({ type: 'alert/FETCH_SUCCESS', payload: { alerts: alerts as unknown as AlertRecord[] } });
        return alerts as unknown as AlertRecord[];
      } catch {
        // Mock fallback
        const now = new Date().toISOString();
        const mockAlerts: AlertRecord[] = [
          { id: 'a1', batch: 'z3', type: 'rain_detected', severity: 'critical', alertTier: 'red', processingStage: 'drying', responseProtocol: 'Cover drying beds with tarpaulin. Move beans under shelter if available.', valueAtRisk: 112.50, message: 'Rain detected at drying area — cover beans immediately', threshold: 0, currentValue: 1, resolved: false, created: now },
          { id: 'a2', batch: 'z3', type: 'drying_humidity_high', severity: 'high', alertTier: 'red', processingStage: 'drying', responseProtocol: 'Reduce drying bed depth to 3-5cm. Turn beans. Use fans for forced airflow.', valueAtRisk: 112.50, message: 'RH 78% — mold risk. Reduce bed depth, increase airflow.', threshold: 75, currentValue: 78, resolved: false, created: now },
          { id: 'a3', batch: 'z3', type: 'drying_too_hot', severity: 'high', alertTier: 'red', processingStage: 'drying', responseProtocol: 'Add shade (11am-2pm). Reduce bed depth. Turn beans. Check internal moisture.', valueAtRisk: 75.00, message: 'Bean temp 42°C — case hardening risk. Shade during peak sun.', threshold: 40, currentValue: 42, resolved: false, created: now },
          { id: 'a4', batch: 'z2', type: 'drying_humidity_elevated', severity: 'low', alertTier: 'yellow', processingStage: 'drying', responseProtocol: 'Increase turning frequency to every 2-3 hours. Monitor for surface mold.', valueAtRisk: 31.20, message: 'RH 72% — elevated, increase turning frequency', threshold: 65, currentValue: 72, resolved: false, created: now },
          { id: 'a5', batch: 'z2', type: 'drying_warm', severity: 'low', alertTier: 'yellow', processingStage: 'drying', responseProtocol: 'Consider partial shade during midday. Check moisture content.', valueAtRisk: 20.80, message: 'Bean temp 38°C — drying fast, monitor moisture', threshold: 35, currentValue: 38, resolved: false, created: now },
          { id: 'a6', batch: 'z1', type: 'ph_dropped', severity: 'low', alertTier: 'yellow', processingStage: 'fermentation', responseProtocol: 'Prepare washing station. Check bean surface by touch — when mucilage feels rough/gritty, fermentation is complete.', valueAtRisk: 4.50, message: 'pH 4.35 approaching target zone — prepare to stop', threshold: 4.0, currentValue: 4.35, resolved: false, created: now },
        ];
        dispatch({ type: 'alert/FETCH_SUCCESS', payload: { alerts: mockAlerts } });
        return mockAlerts;
      }
    },

    resolveAlert: async (alertId: string): Promise<void> => {
      try {
        await pb.collection('alerts').update(alertId, {
          resolved: true,
          resolvedAt: new Date().toISOString(),
        });
        dispatch({ type: 'alert/RESOLVE', payload: { alertId } });
        notifySuccess('Alert acknowledged');
        await fx.fetchAlerts();
        await fx.fetchSummary();
      } catch {
        notifyError('Failed to acknowledge alert');
      }
    },

    // ── Analysis ────────────────────────────────────────────────

    fetchAnalysis: async (batchId: string): Promise<BatchAnalysis | null> => {
      try {
        const results = await pb.collection('batch_analysis').getFullList({
          filter: `batch="${batchId}"`,
          sort: '-createdAt', // batch_analysis has createdAt (no `created`)
        });
        if (results.length > 0) {
          const analysis = results[0] as unknown as BatchAnalysis;
          dispatch({ type: 'analysis/FETCH_SUCCESS', payload: { analysis } });
          return analysis;
        }
        dispatch({ type: 'analysis/CLEAR' });
        return null;
      } catch {
        dispatch({ type: 'analysis/CLEAR' });
        return null;
      }
    },

    fetchAnalysisHistory: async (batchId: string): Promise<AnalysisHistoryEntry[]> => {
      try {
        const results = await pb.collection('analysis_history').getFullList({
          filter: `batch="${batchId}"`,
          sort: '-created', // analysis_history has `created` (no createdAt)
        }) as unknown as AnalysisHistoryEntry[];
        dispatch({ type: 'analysis/HISTORY_FETCH_SUCCESS', payload: { history: results } });
        return results;
      } catch {
        dispatch({ type: 'analysis/HISTORY_FETCH_SUCCESS', payload: { history: [] } });
        return [];
      }
    },

    // Archive the current analysis to analysis_history before creating a new one
    archiveAnalysis: async (batchId: string): Promise<void> => {
      try {
        const results = await pb.collection('batch_analysis').getFullList({
          filter: `batch="${batchId}"`,
          sort: '-createdAt', // batch_analysis has createdAt (no `created`)
        });
        if (results.length > 0) {
          const current = results[0] as any;
          await pb.collection('analysis_history').create({
            batch: batchId,
            stage: current.stage,
            stageNumber: current.stageNumber,
            totalStages: current.totalStages,
            riskLevel: current.riskLevel,
            predictedScore: current.predictedScore,
            estimatedHoursRemaining: current.estimatedHoursRemaining,
            recommendation: current.recommendation,
            originalAnalysisId: current.id,
          });
        }
      } catch {
        // graceful — history archival failure shouldn't block new analysis
      }
    },

    // Rule-based fermentation analysis engine
    triggerAnalysis: async (batchId: string): Promise<BatchAnalysis | null> => {
      try {
        await fx.archiveAnalysis(batchId);

        const batch = await fx.fetchLot(batchId);
        if (!batch) return null;

        // Fetch recent readings to compute ΔpH/h
        const recentReadings = await pb.collection('batch_readings').getFullList({
          filter: `batch="${batchId}"`,
          sort: '-timestamp',
          limit: 8,
        }) as unknown as { ph?: number | null; temperature?: number | null; co2?: number | null; timestamp: string }[];

        const ph = batch.latestPh ?? 5.5;
        const tankTemp = batch.latestTemp ?? 24;
        const ambientTemp = batch.ambientTemp ?? tankTemp;
        const co2Ppm = batch.latestCo2 ?? null;

        // ΔpH/h from recent readings
        const phRateOfChange = computePhRate(recentReadings);

        // Elapsed hours since batch start
        const elapsedHours = batch.startedAt
          ? (Date.now() - new Date(batch.startedAt).getTime()) / 3_600_000
          : 0;

        // Variety thresholds
        const varietyKey = (batch.coffeeVariety ?? '').toLowerCase().trim();
        const varietyPh = VARIETY_PH[varietyKey] ?? VARIETY_PH['typica'];

        // Fermentation phase from pH
        const fermentationPhase = classifyPhase(ph);
        const phaseInfo = WASHED_PHASES.find(p => p.phase === fermentationPhase);

        // Stage label + stageNumber from phase
        const phaseStageMap: Record<FermentationPhase, { label: string; num: number }> = {
          phase1:   { label: 'Initial Breakdown',    num: 1 },
          phase2:   { label: 'Primary Fermentation', num: 2 },
          phase3:   { label: 'Active Acid Drop',     num: 3 },
          phase4:   { label: 'Finish Zone',          num: 4 },
          complete: { label: 'Fermentation Complete', num: 5 },
        };
        const stageInfo = phaseStageMap[fermentationPhase];

        // Run decision rules
        const triggeredRules = runRules({
          process: batch.processType,
          ph,
          tankTemp,
          ambientTemp,
          co2Ppm,
          phRatePerHour: phRateOfChange,
          elapsedHours,
          varietyFloor: varietyPh.floor,
          varietyOptimal: varietyPh.optimal,
        });

        // Derive risk level from rules
        const hasCritical = triggeredRules.some(r => r.status === 'critical');
        const hasWarn = triggeredRules.some(r => r.status === 'warn');
        const riskLevel: 'safe' | 'caution' | 'warning' | 'critical' = hasCritical
          ? 'critical'
          : hasWarn
          ? 'warning'
          : 'safe';

        // Predicted score: start from variety-process baseline, subtract for risks
        let predictedScore = batch.processType === 'anaerobic' ? 86.0
          : batch.processType === 'natural' ? 84.0
          : batch.processType === 'honey' ? 85.0
          : 83.0;

        const phDistanceFromOptimal = Math.abs(ph - varietyPh.optimal);
        predictedScore -= phDistanceFromOptimal * 3;
        if (hasCritical) predictedScore -= 5;
        else if (hasWarn) predictedScore -= 2;
        if (tankTemp > 30) predictedScore -= 3;
        predictedScore = Math.max(60, Math.min(94, predictedScore));

        // Temperature-adjusted ETA using Arrhenius approximation
        const phRemaining = Math.max(0, ph - varietyPh.optimal);
        const baseRatePhPerHour = 0.08;
        const adjustedRate = baseRatePhPerHour * tempRateMultiplier(tankTemp);
        const tempAdjustedEta = adjustedRate > 0 ? phRemaining / adjustedRate : null;

        // Build recommendation text from highest-priority rules
        const criticalRules = triggeredRules.filter(r => r.status === 'critical');
        const warnRules = triggeredRules.filter(r => r.status === 'warn');
        let recommendation = '';
        if (criticalRules.length > 0) {
          recommendation = criticalRules.map(r => r.message).join(' • ');
        } else if (warnRules.length > 0) {
          recommendation = warnRules.map(r => r.message).join(' • ');
        } else {
          recommendation = `Fermentation is in ${stageInfo.label} phase. pH ${ph.toFixed(2)}, target ${varietyPh.optimal}. Continue monitoring.`;
        }

        // Feature 3 — Process Optimizer recommendations
        const processRecommendations = computeProcessOptimizer({
          variety: batch.coffeeVariety ?? 'typica',
          process: batch.processType,
          flavorProfile: batch.targetFlavorProfile ?? '',
          ambientTemp,
        });

        // Feature 4 — Similar completed batches
        const allBatches = await pb.collection('batches').getFullList({
          filter: `status="completed" && id != "${batchId}"`,
          sort: '-endedAt',
        }) as unknown as LotRecord[];

        const similarBatches: SimilarBatch[] = allBatches
          .map(b => ({
            batchId: b.id,
            batchName: b.name,
            variety: b.coffeeVariety ?? '',
            processType: b.processType,
            actualCuppingScore: b.actualCuppingScore,
            predictedScore: b.predictedScore,
            similarityScore: computeSimilarityScore(
              { variety: batch.coffeeVariety ?? '', process: batch.processType, elapsedHours, finalPh: ph },
              b,
            ),
            fermentationHours: b.endedAt && b.startedAt
              ? Math.round((new Date(b.endedAt).getTime() - new Date(b.startedAt).getTime()) / 3_600_000)
              : undefined,
            stopPh: b.latestPh,
          }))
          .filter(b => b.similarityScore >= 30)
          .sort((a, b) => b.similarityScore - a.similarityScore)
          .slice(0, 3);

        const analysis = await pb.collection('batch_analysis').create({
          batch: batchId,
          stage: stageInfo.label,
          stageNumber: stageInfo.num,
          totalStages: 5,
          riskLevel,
          predictedScore: Math.round(predictedScore * 10) / 10,
          estimatedHoursRemaining: tempAdjustedEta != null ? Math.round(tempAdjustedEta * 10) / 10 : null,
          recommendation,
          fermentationPhase,
          phRateOfChange: phRateOfChange != null ? Math.round(phRateOfChange * 1000) / 1000 : null,
          tempAdjustedEta: tempAdjustedEta != null ? Math.round(tempAdjustedEta * 10) / 10 : null,
          triggeredRules: JSON.stringify(triggeredRules),
          phasePh: phaseInfo ? JSON.stringify({ min: phaseInfo.phMin, max: phaseInfo.phMax }) : null,
          varietyFloor: varietyPh.floor,
          processRecommendations: JSON.stringify(processRecommendations),
          similarBatches: JSON.stringify(similarBatches),
        }) as unknown as BatchAnalysis;

        dispatch({ type: 'analysis/FETCH_SUCCESS', payload: { analysis } });
        notifySuccess('Analysis complete', 'Fermentation analysis updated.');
        await fx.fetchAnalysisHistory(batchId);
        await fx.fetchLots();
        await fx.fetchAlerts();
        await fx.fetchSummary();
        return analysis;
      } catch (error) {
        notifyError('Analysis failed');
        return null;
      }
    },

    // ── Feature 4: Submit actual cupping score ──────────────────

    submitCuppingScore: async (batchId: string, score: number): Promise<void> => {
      try {
        const lot = await pb.collection('batches').update(batchId, {
          actualCuppingScore: score,
        }) as unknown as LotRecord;
        dispatch({ type: 'lot/UPDATE_SUCCESS', payload: { lot } });
        notifySuccess('Cupping score saved', `Score ${score.toFixed(1)} recorded.`);
        await fx.fetchLots();
        await fx.fetchSummary();
      } catch {
        notifyError('Failed to save cupping score');
      }
    },

    // ── Feature 5: Recipe library ───────────────────────────────

    fetchRecipes: async (): Promise<Recipe[]> => {
      try {
        const recipes = await pb.collection('recipes').getFullList({
          sort: '-avgCuppingScore,-batchCount',
        }) as unknown as Recipe[];
        dispatch({ type: 'recipe/FETCH_SUCCESS', payload: { recipes } });
        return recipes;
      } catch {
        dispatch({ type: 'recipe/FETCH_SUCCESS', payload: { recipes: [] } });
        return [];
      }
    },

    // Mock RAG — retrieve recipes + completed batches, ground a reference.
    // Read-only; never mutates. Pure logic lives in recipeRetrieval.ts.
    retrieveReferences: async (query: RetrievalQuery): Promise<void> => {
      try {
        const recipes = await pb.collection('recipes').getFullList({
          sort: '-avgCuppingScore,-batchCount',
        }) as unknown as Recipe[];
        const completed = await pb.collection('batches').getFullList({
          filter: `status="completed"`,
          sort: '-endedAt',
        }) as unknown as LotRecord[];

        const reference = buildRetrievedReference(query, recipes, completed);
        dispatch({ type: 'recipe/RETRIEVE_SUCCESS', payload: { reference } });
      } catch {
        dispatch({ type: 'recipe/RETRIEVE_SUCCESS', payload: { reference: null } });
      }
    },

    saveRecipe: async (batchId: string): Promise<Recipe | null> => {
      try {
        const batch = await fx.fetchLot(batchId);
        if (!batch || batch.status !== 'completed') {
          notifyError('Batch must be completed before saving a recipe');
          return null;
        }

        const fermentationHours = batch.endedAt && batch.startedAt
          ? Math.round((new Date(batch.endedAt).getTime() - new Date(batch.startedAt).getTime()) / 3_600_000)
          : undefined;

        // Check if a recipe with same variety+process+flavor already exists
        const variety = batch.coffeeVariety ?? 'Unknown';
        const flavor = batch.targetFlavorProfile ?? '';
        const existingList = await pb.collection('recipes').getFullList({
          filter: `variety="${variety}" && processType="${batch.processType}"`,
        }) as unknown as Recipe[];

        const score = batch.actualCuppingScore ?? batch.predictedScore;
        const existing = existingList.find(r => (r.targetFlavorProfile ?? '') === flavor);

        let recipe: Recipe;
        if (existing) {
          // Update running average
          const prevCount = existing.batchCount ?? 1;
          const prevAvg = existing.avgCuppingScore ?? score ?? 80;
          const newAvg = score != null
            ? Math.round(((prevAvg * prevCount + score) / (prevCount + 1)) * 10) / 10
            : prevAvg;

          recipe = await pb.collection('recipes').update(existing.id, {
            avgCuppingScore: newAvg,
            batchCount: prevCount + 1,
            fermentationHours: fermentationHours ?? existing.fermentationHours,
            targetPh: batch.latestPh ?? existing.targetPh,
            ambientTempMin: Math.min(batch.ambientTemp ?? 26, existing.ambientTempMin ?? 999),
            ambientTempMax: Math.max(batch.ambientTemp ?? 26, existing.ambientTempMax ?? 0),
            lastUpdated: new Date().toISOString(),
          }) as unknown as Recipe;
        } else {
          recipe = await pb.collection('recipes').create({
            variety,
            processType: batch.processType,
            targetFlavorProfile: flavor,
            targetPh: batch.latestPh,
            fermentationHours,
            ambientTempMin: batch.ambientTemp,
            ambientTempMax: batch.ambientTemp,
            avgCuppingScore: score,
            batchCount: 1,
            notes: batch.notes ?? '',
            lastUpdated: new Date().toISOString(),
          }) as unknown as Recipe;
        }

        dispatch({ type: 'recipe/SAVE_SUCCESS', payload: { recipe } });
        notifySuccess('Recipe saved', `Recipe for ${variety} ${batch.processType} updated.`);
        return recipe;
      } catch {
        notifyError('Failed to save recipe');
        return null;
      }
    },

    // ── Loss Reduction Effects ───────────────────────────────────

    fetchLossSummary: async (): Promise<void> => {
      try {
        const resp = await fetch(`${pb.baseURL}/api/custom/loss/summary`);
        if (resp.ok) {
          const summary = await resp.json() as LossSummary;
          dispatch({ type: 'loss/FETCH_SUMMARY_SUCCESS', payload: { summary } });
          return;
        }
      } catch {
        // server unavailable — use mock fallback
      }

      // Mock fallback for demo/pitching without PocketBase
      const mockSummary: LossSummary = {
        activeZones: 3,
        totalCherryKg: 350,
        goodLossKg: 265.5,
        badLossKg: 1.5,
        lossValueEstimate: 11.25,
        lossPreventedKg: 3.5,
        lossPreventedValue: 262.50,
        sensorInvestment: 150,
        roi: 75,
        alertsByTier: { green: 2, yellow: 3, red: 3 },
        lossByStage: [
          { stage: 'cherry_reception', stageLabel: 'Cherry Reception', initialWeightKg: 80, expectedWeightKg: 73.6, actualWeightKg: 74, goodLossKg: 6, badLossKg: 0, badLossPercent: 0, valueAtRisk: 0 },
          { stage: 'fermentation', stageLabel: 'Fermentation', initialWeightKg: 100, expectedWeightKg: 41, actualWeightKg: 41, goodLossKg: 59, badLossKg: 0, badLossPercent: 0, valueAtRisk: 0 },
          { stage: 'drying', stageLabel: 'Drying', initialWeightKg: 250, expectedWeightKg: 50, actualWeightKg: 53.5, goodLossKg: 196.5, badLossKg: 1.5, badLossPercent: 2.7, valueAtRisk: 11.25 },
          { stage: 'storage', stageLabel: 'Storage', initialWeightKg: 150, expectedWeightKg: 22.5, actualWeightKg: 22.5, goodLossKg: 4, badLossKg: 0, badLossPercent: 0, valueAtRisk: 0 },
        ],
        lossByCategory: [
          { category: 'mold', categoryLabel: 'Mold Growth', weightKg: 2.3, value: 172.50, count: 2, preventedCount: 1 },
          { category: 'over_ferment', categoryLabel: 'Over-Fermentation', weightKg: 2.0, value: 150.00, count: 1, preventedCount: 1 },
          { category: 'case_hardening', categoryLabel: 'Case Hardening', weightKg: 0.5, value: 37.50, count: 1, preventedCount: 0 },
          { category: 're_wetting', categoryLabel: 'Re-Wetting', weightKg: 0.2, value: 15.00, count: 1, preventedCount: 0 },
        ],
        recentAlerts: [
          { id: 'a1', type: 'rain_detected', severity: 'critical', alertTier: 'red', message: 'Rain detected at drying area — cover beans immediately', responseProtocol: 'Cover drying beds with tarpaulin. Move beans under shelter.', processingStage: 'drying', valueAtRisk: 112.50, resolved: false, created: new Date().toISOString() } as any,
          { id: 'a2', type: 'drying_humidity_high', severity: 'high', alertTier: 'red', message: 'RH 78% — mold risk. Reduce bed depth.', responseProtocol: 'Reduce bed depth to 3-5cm. Turn beans. Use fans.', processingStage: 'drying', valueAtRisk: 112.50, resolved: false, created: new Date().toISOString() } as any,
          { id: 'a3', type: 'drying_too_hot', severity: 'high', alertTier: 'red', message: 'Bean temp 42°C — case hardening risk', responseProtocol: 'Add shade. Reduce bed depth. Turn beans.', processingStage: 'drying', valueAtRisk: 75.00, resolved: false, created: new Date().toISOString() } as any,
          { id: 'a4', type: 'drying_humidity_elevated', severity: 'low', alertTier: 'yellow', message: 'RH 72% — increase turning', responseProtocol: 'Increase turning frequency to 2-3h.', processingStage: 'drying', valueAtRisk: 31.20, resolved: false, created: new Date().toISOString() } as any,
        ],
        processByType: [
          { processType: 'washed', count: 3 },
          { processType: 'natural', count: 1 },
          { processType: 'honey', count: 1 },
        ],
      };
      dispatch({ type: 'loss/FETCH_SUMMARY_SUCCESS', payload: { summary: mockSummary } });
    },

    fetchLossEvents: async (): Promise<void> => {
      try {
        const resp = await fetch(`${pb.baseURL}/api/custom/loss/events`);
        if (resp.ok) {
          const events = await resp.json() as LossEvent[];
          dispatch({ type: 'loss/FETCH_EVENTS_SUCCESS', payload: { events } });
          return;
        }
      } catch {
        // graceful degradation
      }

      // Mock fallback
      const mockEvents: LossEvent[] = [
        { id: 'le1', batch: 'z3-id', processingStage: 'drying', lossCategory: 're_wetting', weightLostKg: 0.2, valueLost: 15.00, detectedBy: 'rain', prevented: false, created: new Date().toISOString() },
        { id: 'le2', batch: 'z3-id', processingStage: 'drying', lossCategory: 'case_hardening', weightLostKg: 0.5, valueLost: 37.50, detectedBy: 'temperature', prevented: false, created: new Date(Date.now() - 900000).toISOString() },
        { id: 'le3', batch: 'z3-id', processingStage: 'drying', lossCategory: 'mold', weightLostKg: 0.8, valueLost: 60.00, detectedBy: 'humidity', prevented: false, created: new Date(Date.now() - 1800000).toISOString() },
        { id: 'le4', batch: 'z4-id', processingStage: 'fermentation', lossCategory: 'over_ferment', weightLostKg: 2.0, valueLost: 150.00, detectedBy: 'ph', prevented: true, created: new Date(Date.now() - 432000000).toISOString() },
        { id: 'le5', batch: 'z4-id', processingStage: 'drying', lossCategory: 'mold', weightLostKg: 1.5, valueLost: 112.50, detectedBy: 'humidity', prevented: true, created: new Date(Date.now() - 360000000).toISOString() },
      ];
      dispatch({ type: 'loss/FETCH_EVENTS_SUCCESS', payload: { events: mockEvents } });
    },

    recordLossEvent: async (data: {
      batchId: string;
      stage: ProcessingStage;
      category: string;
      weightKg: number;
      value: number;
      notes?: string;
    }): Promise<void> => {
      try {
        const resp = await fetch(`${pb.baseURL}/api/custom/loss/events`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            batch: data.batchId,
            processingStage: data.stage,
            lossCategory: data.category,
            weightLostKg: data.weightKg,
            valueLost: data.value,
            notes: data.notes ?? '',
          }),
        });
        if (resp.ok) {
          notifySuccess('Loss event recorded');
          await fx.fetchLossEvents();
        }
      } catch {
        notifyError('Failed to record loss event');
      }
    },

    computeLossFromReading: async (batchId: string, weight: number): Promise<void> => {
      try {
        const batch = await fx.fetchLot(batchId);
        if (!batch || !batch.initialWeightKg || batch.initialWeightKg <= 0) return;

        const stage = (batch.processingStage ?? 'drying') as ProcessingStage;
        const expected = expectedWeightAtStage(batch.initialWeightKg, stage, batch.processType);
        const { goodLossKg, badLossKg } = classifyLoss(weight, expected);

        if (goodLossKg > 0 || badLossKg > 0) {
          await pb.collection('batches').update(batchId, {
            goodLossKg,
            badLossKg,
            lossValueEstimate: batch.pricePerKg ? badLossKg * (batch.pricePerKg * 0.15) : 0,
          });
        }
      } catch {
        // non-critical — loss computation failure shouldn't block reading
      }
    },

    // ── Sensor subscriptions ────────────────────────────────────

    subscribeToReadings: async (_batchId: string): Promise<void> => {
      await pb.collection('batch_readings').subscribe('*', (e) => {
        if (e.action === 'create') {
          dispatch({ type: 'reading/ADD_ONE', payload: { reading: e.record as any } });
        }
      });
    },

    unsubscribeFromReadings: async (): Promise<void> => {
      await pb.collection('batch_readings').unsubscribe('*');
    },

    // ── Initialize all data ─────────────────────────────────────

    initialize: async (): Promise<void> => {
      await Promise.all([
        fx.fetchLots(),
        fx.fetchAlerts(),
        fx.fetchSummary(),
        fx.fetchLossSummary(),
        fx.fetchLossEvents(),
      ]);
    },

    // ── Backward-compat bridge (call fx methods, avoid circular ref) ──
    fetchBatches: () => fx.fetchLots(),
    fetchBatch: (lotId: string) => fx.fetchLot(lotId),
    createBatch: async (data: {
      name: string;
      coffeeVariety?: string;
      processType: 'washed' | 'natural' | 'honey' | 'anaerobic';
      targetFlavorProfile?: string;
      ambientTemp?: number;
      notes?: string;
    }) => {
      try {
        const lot = await pb.collection('batches').create({
          name: data.name,
          coffeeVariety: data.coffeeVariety ?? '',
          processType: data.processType,
          status: 'active',
          processingStage: (DEFAULT_ENABLED_STAGES[data.processType] ?? ALL_STAGES)[0] ?? 'cherry_reception',
          monitoringPhases: 1,
          initialWeightKg: 0,
          pricePerKg: 0,
          targetFlavorProfile: data.targetFlavorProfile ?? '',
          ambientTemp: data.ambientTemp ?? null,
          notes: data.notes ?? '',
          startedAt: new Date().toISOString(),
          latestPh: null,
          latestTemp: null,
          latestWeight: null,
          latestCo2: null,
        }) as unknown as LotRecord;
        notifySuccess('Batch created', `${data.name} is now active.`);
        await fx.fetchLots();
        await fx.fetchSummary();
        return lot;
      } catch (error) {
        notifyError('Failed to create batch');
        dispatch({ type: 'lot/FETCH_ERROR', payload: { error: (error as Error).message } });
        return null;
      }
    },
    updateBatch: (lotId: string, data: any) => fx.updateLot(lotId, data),
    completeBatch: (lotId: string) => fx.completeLot(lotId),
  };

  return fx;
}

export type Effects = ReturnType<typeof createEffects>;
