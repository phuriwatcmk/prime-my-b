// ─── Loss Reduction Engine (Pure Functions) ──────────────────
// Expected weight retention per stage per process method.
// From Coffee Processing Weight Loss document §4.2-4.4.

import type { ProcessType, ProcessingStage, LossEvent, StageLossBreakdown } from '../state/Model';

const EXPECTED_RETENTION: Record<ProcessType, Record<ProcessingStage, number>> = {
  washed: {
    cherry_reception: 0.92,
    depulping: 0.43,
    fermentation: 0.41,
    washing: 0.40,
    drying: 0.19,
    stabilization: 0.19,
    hulling: 0.15,
    storage: 0.15,
  },
  natural: {
    cherry_reception: 0.92,
    depulping: 0.92,
    fermentation: 0.92,
    washing: 0.92,
    drying: 0.20,
    stabilization: 0.20,
    hulling: 0.15,
    storage: 0.14,
  },
  honey: {
    cherry_reception: 0.92,
    depulping: 0.43,
    fermentation: 0.43,
    washing: 0.43,
    drying: 0.20,
    stabilization: 0.20,
    hulling: 0.15,
    storage: 0.14,
  },
  anaerobic: {
    cherry_reception: 0.92,
    depulping: 0.43,
    fermentation: 0.41,
    washing: 0.40,
    drying: 0.19,
    stabilization: 0.19,
    hulling: 0.15,
    storage: 0.15,
  },
};

const STAGE_LABELS: Record<ProcessingStage, string> = {
  cherry_reception: 'Cherry Reception',
  depulping: 'Depulping',
  fermentation: 'Fermentation',
  washing: 'Washing',
  drying: 'Drying',
  stabilization: 'Stabilization',
  hulling: 'Hulling',
  storage: 'Storage',
};

export function stageLabel(stage: ProcessingStage): string {
  return STAGE_LABELS[stage] ?? stage;
}

export function expectedWeightAtStage(
  initialWeightKg: number,
  stage: ProcessingStage,
  processType: ProcessType,
): number {
  const retention = EXPECTED_RETENTION[processType]?.[stage] ?? 0.5;
  return initialWeightKg * retention;
}

export function finalYieldRatio(processType: ProcessType): number {
  return EXPECTED_RETENTION[processType]?.storage ?? 0.15;
}

export function classifyLoss(
  actualWeightKg: number,
  expectedWeightKg: number,
): { goodLossKg: number; badLossKg: number } {
  if (actualWeightKg >= expectedWeightKg) {
    return { goodLossKg: 0, badLossKg: 0 };
  }
  const totalLoss = expectedWeightKg - actualWeightKg;
  const acceptableDeviation = expectedWeightKg * 0.05;
  const badLossKg = Math.max(0, totalLoss - acceptableDeviation);
  const goodLossKg = totalLoss - badLossKg;
  return { goodLossKg, badLossKg };
}

export function lossValueAtRisk(
  initialWeightKg: number,
  badLossKg: number,
  pricePerKg: number,
  processType: ProcessType,
): number {
  if (initialWeightKg <= 0 || pricePerKg <= 0) return 0;
  const ratio = finalYieldRatio(processType);
  return Math.round(badLossKg * ratio * pricePerKg * 100) / 100;
}

export function lossPreventedValue(events: LossEvent[]): number {
  return events
    .filter(e => e.prevented)
    .reduce((sum, e) => sum + (e.valueLost ?? 0), 0);
}

export function lossPreventedKg(events: LossEvent[]): number {
  return events
    .filter(e => e.prevented)
    .reduce((sum, e) => sum + (e.weightLostKg ?? 0), 0);
}

export function computeStageBreakdown(
  initialWeightKg: number,
  currentWeightKg: number,
  stage: ProcessingStage,
  processType: ProcessType,
  pricePerKg: number,
): StageLossBreakdown {
  const expectedKg = expectedWeightAtStage(initialWeightKg, stage, processType);
  const { goodLossKg, badLossKg } = classifyLoss(currentWeightKg, expectedKg);
  const badLossPct = expectedKg > 0 ? Math.round((badLossKg / expectedKg) * 1000) / 10 : 0;
  const valueAtRisk = lossValueAtRisk(initialWeightKg, badLossKg, pricePerKg, processType);

  return {
    stage,
    stageLabel: stageLabel(stage),
    initialWeightKg: Math.round(initialWeightKg * 100) / 100,
    expectedWeightKg: Math.round(expectedKg * 100) / 100,
    actualWeightKg: Math.round(currentWeightKg * 100) / 100,
    goodLossKg: Math.round(goodLossKg * 100) / 100,
    badLossKg: Math.round(badLossKg * 100) / 100,
    badLossPercent: badLossPct,
    valueAtRisk,
  };
}
