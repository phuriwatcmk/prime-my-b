// ─── Lot Pipeline (Kanban Board) ──────────────────────────────
// Process tracker home page. Each lot is a card in its current stage column.
// Stat cards + "New Lot" button sit above the board.

import { useState, useMemo } from 'react';
import {
  Box, Card, Text, Group, Badge, Stack, Button, ActionIcon,
  Tooltip, ScrollArea, Divider, ThemeIcon,
  NumberInput, Textarea, Select, Modal,
} from '@mantine/core';
import {
  IconPlus, IconArrowRight, IconArrowBack, IconAlertTriangle,
  IconCircleCheck, IconCoin,
  IconShieldCheck, IconLeaf, IconTrendingDown, IconWeight,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useStore, dispatch } from '../state/store';
import { createEffects, type Effects } from '../effects';
import { LotCreationWizard } from './LotCreationWizard';
import { classifyLoss, expectedWeightAtStage, lossValueAtRisk } from '../effects/lossEngine';
import type {
  LotRecord, ProcessingStage, AlertTier, LossCategory,
} from '../state/Model';
import { ALL_STAGES, STAGE_LABELS, LOSS_CATEGORY_LABELS } from '../state/Model';
import type { AlertRecord } from '@prime-my-brain/store';

const effects: Effects = createEffects(dispatch as any);

const PROCESS_COLORS: Record<string, string> = {
  washed: 'blue', natural: 'yellow', honey: 'orange', anaerobic: 'violet',
};

const TIER_COLORS: Record<AlertTier, string> = {
  green: 'green', yellow: 'yellow', red: 'red',
};

function lotWorstTier(lotId: string, alerts: AlertRecord[]): AlertTier {
  const lotAlerts = alerts.filter(a => (a as any).batch === lotId && !a.resolved);
  if (lotAlerts.some(a => (a as any).alertTier === 'red')) return 'red';
  if (lotAlerts.some(a => (a as any).alertTier === 'yellow')) return 'yellow';
  if (lotAlerts.some(a => (a as any).alertTier === 'green')) return 'green';
  return 'green';
}

function lotAlertCounts(lotId: string, alerts: AlertRecord[]) {
  const lotAlerts = alerts.filter(a => (a as any).batch === lotId && !a.resolved);
  return { green: 0, yellow: 0, red: 0, ...Object.fromEntries(
    ['green','yellow','red'].map(t => [t, lotAlerts.filter(a => (a as any).alertTier === t).length])
  ) };
}

// ─── Stage Checkpoint Modal ───────────────────────────────────

function StageCheckpointModal({
  opened, onClose, lot, fromStage, toStage,
}: {
  opened: boolean;
  onClose: () => void;
  lot: LotRecord;
  fromStage: ProcessingStage;
  toStage: ProcessingStage;
}) {
  const [weightKg, setWeightKg] = useState<number | ''>('');
  const [lossCategory, setLossCategory] = useState<LossCategory | ''>('');
  const [lossWeight, setLossWeight] = useState<number | ''>('');
  const [lossNotes, setLossNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const alerts = useStore().alerts.filter(a => (a as any).batch === lot.id && !a.resolved);
  const unacknowledgedReds = alerts.filter(a => (a as any).alertTier === 'red' && !a.resolved);

  const expectedWeight = lot.initialWeightKg
    ? expectedWeightAtStage(lot.initialWeightKg, fromStage, lot.processType)
    : 0;

  const lossResult = weightKg !== '' && expectedWeight > 0
    ? classifyLoss(Number(weightKg), expectedWeight)
    : { goodLossKg: 0, badLossKg: 0 };

  const showLossWarning = lossResult.badLossKg > 0;
  const canConfirm = weightKg !== '' && Number(weightKg) > 0 && unacknowledgedReds.length === 0;

  const handleConfirm = async () => {
    if (!canConfirm || submitting) return;
    setSubmitting(true);

    await effects.advanceLotStage(lot.id, fromStage, toStage, Number(weightKg));

    if (showLossWarning && lossCategory) {
      await effects.recordLossEvent({
        batchId: lot.id,
        stage: fromStage,
        category: lossCategory,
        weightKg: Number(lossWeight) || lossResult.badLossKg,
        value: lot.pricePerKg
          ? lossValueAtRisk(lot.initialWeightKg ?? 0, Number(lossWeight) || lossResult.badLossKg, lot.pricePerKg, lot.processType)
          : 0,
        notes: lossNotes || undefined,
      });
    }

    setSubmitting(false);
    onClose();
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Box>
          <Text size="lg" fw={800}>Complete Stage</Text>
          <Text size="xs" c="dimmed" ff="'Space Mono', monospace">
            {STAGE_LABELS[fromStage]} → {STAGE_LABELS[toStage]}
          </Text>
        </Box>
      }
      size="md"
      centered
    >
      <Stack gap="md">
        <Card withBorder bg="warm-ivory.1" padding="sm">
          <Group gap="xl">
            <Box>
              <Text fz={9} c="dimmed" ff="'Space Mono', monospace" tt="uppercase">Lot</Text>
              <Text size="sm" fw={600}>{lot.name}</Text>
            </Box>
            <Box>
              <Text fz={9} c="dimmed" ff="'Space Mono', monospace" tt="uppercase">Expected Weight</Text>
              <Text size="sm" fw={600} ff="'Space Mono', monospace">{expectedWeight.toFixed(1)} kg</Text>
            </Box>
          </Group>
        </Card>

        <NumberInput
          label="Current Weight (kg) *"
          description={`Expected: ~${expectedWeight.toFixed(1)} kg at this stage`}
          placeholder="Weigh the lot and enter result"
          value={weightKg}
          onChange={v => setWeightKg(v === '' || v == null ? '' : Number(v))}
          min={0}
          decimalScale={1}
          data-autofocus
        />

        {weightKg !== '' && Number(weightKg) > 0 && (
          <Card withBorder bg={showLossWarning ? 'red.0' : 'forest-green.0'} padding="sm">
            <Group gap="xs">
              <ThemeIcon size="sm" variant="light" color={showLossWarning ? 'red' : 'forest-green'}>
                {showLossWarning ? <IconAlertTriangle size={12} /> : <IconCircleCheck size={12} />}
              </ThemeIcon>
              <Box>
                <Text size="xs" fw={600} c={showLossWarning ? 'red.7' : 'forest-green.7'}>
                  {showLossWarning
                    ? `${lossResult.badLossKg.toFixed(1)} kg bad loss detected`
                    : 'Weight within expected range'}
                </Text>
                <Text size="xs" c="dimmed">
                  Good loss: {lossResult.goodLossKg.toFixed(1)} kg
                  {showLossWarning && ` | Bad loss: ${lossResult.badLossKg.toFixed(1)} kg`}
                </Text>
              </Box>
            </Group>
          </Card>
        )}

        {showLossWarning && (
          <>
            <Divider label="Log Loss Event" labelPosition="left" />
            <Select
              label="Loss Category"
              data={Object.entries(LOSS_CATEGORY_LABELS).map(([v, l]) => ({ value: v, label: l }))}
              value={lossCategory}
              onChange={v => setLossCategory(v as LossCategory)}
              placeholder="Select type..."
            />
            <NumberInput
              label="Weight Lost (kg)"
              value={lossWeight}
              onChange={v => setLossWeight(v === '' || v == null ? '' : Number(v))}
              min={0}
              decimalScale={1}
            />
            <Textarea
              label="Notes"
              placeholder="What happened?"
              value={lossNotes}
              onChange={e => setLossNotes(e.currentTarget.value)}
              rows={2}
            />
          </>
        )}

        {unacknowledgedReds.length > 0 && (
          <Card withBorder bg="red.0" padding="sm">
            <Group gap="xs">
              <IconAlertTriangle size={16} color="var(--mantine-color-red-6)" />
              <Text size="xs" c="red.7" fw={500}>
                {unacknowledgedReds.length} red alert{unacknowledgedReds.length > 1 ? 's' : ''} must be acknowledged before advancing.
              </Text>
            </Group>
          </Card>
        )}

        <Group grow>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={handleConfirm}
            loading={submitting}
            disabled={!canConfirm}
            bg="forest-green.6"
            rightSection={<IconArrowRight size={16} />}
          >
            Confirm & Advance
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

// ─── Rework Modal ──────────────────────────────────────────────

function ReworkModal({
  opened, onClose, lot, currentStage,
}: {
  opened: boolean;
  onClose: () => void;
  lot: LotRecord;
  currentStage: ProcessingStage;
}) {
  const [targetStage, setTargetStage] = useState<ProcessingStage | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const enabledStages = lot.enabledStages ?? ALL_STAGES;
  const currentIdx = enabledStages.indexOf(currentStage);
  const previousStages = enabledStages.slice(0, currentIdx);

  const canSubmit = targetStage && reason.trim().length > 0;

  const handleSubmit = async () => {
    if (!canSubmit || submitting || !targetStage) return;
    setSubmitting(true);
    await effects.reworkLot(lot.id, currentStage, targetStage, reason);
    setSubmitting(false);
    onClose();
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={<Text size="lg" fw={800}>Rework Lot</Text>}
      size="sm"
      centered
    >
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          Move <b>{lot.name}</b> back to a previous stage. This will log a rework event.
        </Text>

        <Select
          label="Return to Stage"
          data={previousStages.map(s => ({ value: s, label: STAGE_LABELS[s] }))}
          value={targetStage}
          onChange={v => setTargetStage(v as ProcessingStage)}
          placeholder="Select previous stage..."
        />

        <Textarea
          label="Reason *"
          placeholder="Why does this lot need rework?"
          value={reason}
          onChange={e => setReason(e.currentTarget.value)}
          rows={3}
        />

        <Group grow>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} loading={submitting} disabled={!canSubmit} color="yellow">
            Rework
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════════
// Lot Card — Production grade: accent top bar, lifted hover, dense meta
// ═══════════════════════════════════════════════════════════════

function LotCard({
  lot, alerts, onClick, onAdvance, onRework,
}: {
  lot: LotRecord;
  alerts: AlertRecord[];
  onClick: () => void;
  onAdvance: () => void;
  onRework: () => void;
}) {
  const tier = lotWorstTier(lot.id, alerts);
  const counts = lotAlertCounts(lot.id, alerts);
  const borderColor = TIER_COLORS[tier];
  const enabledStages = lot.enabledStages ?? ALL_STAGES;
  const currentIdx = enabledStages.indexOf(lot.processingStage);
  const isLastStage = currentIdx >= enabledStages.length - 1;
  const canRework = currentIdx > 0;
  const hasIssue = (lot.badLossKg ?? 0) > 0 || counts.red > 0;
  const weightPct = lot.initialWeightKg && lot.latestWeight
    ? Math.min(100, (lot.latestWeight / lot.initialWeightKg) * 100)
    : 0;

  const tierBg: Record<string, string> = { green: '#10b981', yellow: '#f59e0b', red: '#ef4444' };

  return (
    <Card
      padding={0}
      radius="lg"
      style={{
        cursor: 'pointer',
        overflow: 'hidden',
        transition: 'all 0.18s ease',
        borderColor: hasIssue ? 'var(--mantine-color-red-2)' : 'var(--mantine-color-warm-ivory-3)',
      }}
      onClick={onClick}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = '0 8px 24px rgba(30,61,47,0.08), 0 2px 8px rgba(30,61,47,0.06)';
        e.currentTarget.style.transform = 'translateY(-1px)';
        e.currentTarget.style.borderColor = hasIssue ? 'var(--mantine-color-red-3)' : 'var(--mantine-color-forest-green-2)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = '0 1px 2px rgba(30,61,47,0.04)';
        e.currentTarget.style.transform = 'none';
        e.currentTarget.style.borderColor = hasIssue ? 'var(--mantine-color-red-2)' : 'var(--mantine-color-warm-ivory-3)';
      }}
    >
      {/* Top accent */}
      <Box h={3} style={{ background: tierBg[borderColor] ?? tierBg.green, flexShrink: 0 }} />

      <Stack gap={0}>
        <Box p="sm" pb="xs">
          <Group justify="space-between" wrap="nowrap" align="flex-start" mb={6}>
            <Box style={{ flex: 1, minWidth: 0 }}>
              <Group gap={6} wrap="nowrap" mb={2}>
                <Box
                  w={8} h={8}
                  style={{ borderRadius: '50%', background: tierBg[borderColor], flexShrink: 0, boxShadow: `0 0 0 4px ${tierBg[borderColor]}18` }}
                />
                <Text size="sm" fw={700} truncate lh={1.2} style={{ letterSpacing: '-0.01em' }}>
                  {lot.name}
                </Text>
              </Group>
              <Group gap={4} wrap="nowrap">
                {lot.coffeeVariety && (
                  <Text fz={10} c="dimmed" ff="'Space Mono', monospace" truncate style={{ maxWidth: 110 }}>
                    {lot.coffeeVariety}
                  </Text>
                )}
                {lot.coffeeVariety && <Text fz={10} c="dimmed">·</Text>}
                <Text fz={10} c="dimmed" tt="capitalize" fw={500}>{lot.processType}</Text>
              </Group>
            </Box>
            <Badge
              size="xs"
              variant="light"
              color={PROCESS_COLORS[lot.processType]}
              tt="capitalize"
              radius="sm"
              styles={{ root: { border: '1px solid var(--mantine-color-warm-ivory-3)', fontWeight: 600 } }}
            >
              {lot.processType}
            </Badge>
          </Group>

          {/* Weight */}
          {lot.initialWeightKg != null && lot.initialWeightKg > 0 && lot.latestWeight != null && (
            <Box
              mt="xs"
              p={8}
              style={{
                borderRadius: 10,
                background: hasIssue ? 'var(--mantine-color-red-0)' : 'var(--mantine-color-warm-ivory-1)',
                border: `1px solid ${hasIssue ? 'var(--mantine-color-red-2)' : 'var(--mantine-color-warm-ivory-2)'}`,
              }}
            >
              <Group justify="space-between" mb={6}>
                <Group gap={4}>
                  <IconWeight size={10} color="var(--mantine-color-dimmed)" />
                  <Text fz={10} fw={700} ff="'Space Mono', monospace" c={hasIssue ? 'red.7' : 'dimmed'} tt="uppercase" lts="0.04em">
                    Mass
                  </Text>
                </Group>
                <Group gap={4}>
                  <Text fz={11} fw={700} ff="'Space Mono', monospace">
                    {lot.latestWeight.toFixed(1)}
                  </Text>
                  <Text fz={10} c="dimmed" ff="'Space Mono', monospace">/ {lot.initialWeightKg.toFixed(1)} kg</Text>
                  {lot.badLossKg != null && lot.badLossKg > 0 && (
                    <Badge size="xs" color="red" variant="filled" ff="'Space Mono', monospace" fz={9} style={{ height: 18 }}>
                      −{lot.badLossKg.toFixed(1)}kg
                    </Badge>
                  )}
                </Group>
              </Group>
              <Box style={{ display: 'flex', height: 6, borderRadius: 999, overflow: 'hidden', background: '#e9ecef', padding: 1 }}>
                <Box style={{
                  width: `${weightPct}%`,
                  background: hasIssue
                    ? 'linear-gradient(90deg, #ef4444, #f87171)'
                    : 'linear-gradient(90deg, #1e3d2f, #387750)',
                  borderRadius: 999,
                  transition: 'width 0.4s ease',
                }} />
              </Box>
              <Group justify="space-between" mt={4}>
                <Text fz={9} c="dimmed" ff="'Space Mono', monospace">{weightPct.toFixed(0)}% retained</Text>
                {!hasIssue && <Text fz={9} c="forest-green.6" fw={600} ff="'Space Mono', monospace">On track</Text>}
              </Group>
            </Box>
          )}

          {/* Alerts */}
          {(counts.red > 0 || counts.yellow > 0) && (
            <Group gap={4} mt="xs">
              {counts.red > 0 && (
                <Badge size="xs" color="red" variant="filled" leftSection={<IconAlertTriangle size={10} />} ff="'Space Mono', monospace" fz={9} radius="sm">
                  {counts.red} critical
                </Badge>
              )}
              {counts.yellow > 0 && (
                <Badge size="xs" color="yellow" variant="filled" c="dark" ff="'Space Mono', monospace" fz={9} radius="sm">
                  {counts.yellow} watch
                </Badge>
              )}
            </Group>
          )}
        </Box>

        {/* Footer actions */}
        <Box
          px="sm" py={8}
          style={{
            background: 'var(--mantine-color-warm-ivory-0)',
            borderTop: '1px solid var(--mantine-color-warm-ivory-2)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}
        >
          <Group gap={4}>
            {canRework ? (
              <Tooltip label="Send back to previous stage">
                <ActionIcon size="sm" variant="subtle" color="gray" radius="md" onClick={(e) => { e.stopPropagation(); onRework(); }}>
                  <IconArrowBack size={14} />
                </ActionIcon>
              </Tooltip>
            ) : <Box w={28} />}
            <Text fz={10} c="dimmed" ff="'Space Mono', monospace" visibleFrom="sm">
              {STAGE_LABELS[lot.processingStage] ?? lot.processingStage}
            </Text>
          </Group>
          {!isLastStage && lot.status !== 'completed' ? (
            <Button
              size="compact-xs"
              radius="md"
              variant="filled"
              color="forest-green"
              rightSection={<IconArrowRight size={12} />}
              styles={{ root: { fontWeight: 700, fontSize: 11, height: 26, paddingLeft: 10, paddingRight: 8 } }}
              onClick={(e) => { e.stopPropagation(); onAdvance(); }}
            >
              Advance
            </Button>
          ) : (
            <Badge size="xs" variant="light" color="gray" ff="'Space Mono', monospace">Done</Badge>
          )}
        </Box>
      </Stack>
    </Card>
  );
}

// ─── Stat Cards Header — production KPIs ─────────────────────

function StatCards({ lossSummary }: { lossSummary: any }) {
  if (!lossSummary) {
    return (
      <Group grow mb="md" gap="sm">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} radius="lg" padding="md" bg="white" style={{ opacity: 0.6, borderColor: 'var(--mantine-color-warm-ivory-2)' }}>
            <Group gap="sm">
              <Box w={36} h={36} bg="warm-ivory.2" style={{ borderRadius: 10 }} />
              <Box style={{ flex: 1 }}>
                <Box w={60} h={8} bg="warm-ivory.3" style={{ borderRadius: 4, marginBottom: 6 }} />
                <Box w={80} h={12} bg="warm-ivory.3" style={{ borderRadius: 4 }} />
              </Box>
            </Group>
          </Card>
        ))}
      </Group>
    );
  }

  const stats = [
    {
      label: 'Value at Risk',
      value: `$${(lossSummary.lossValueEstimate ?? 0).toFixed(0)}`,
      sub: `${(lossSummary.badLossKg ?? 0).toFixed(1)}kg bad loss`,
      color: '#ef4444',
      bg: 'linear-gradient(135deg, #fef2f2 0%, #fff 100%)',
      icon: IconAlertTriangle,
    },
    {
      label: 'Loss to Date',
      value: `${(lossSummary.badLossKg ?? 0).toFixed(1)} kg`,
      sub: 'across all stages',
      color: '#f59e0b',
      bg: 'linear-gradient(135deg, #fffbeb 0%, #fff 100%)',
      icon: IconTrendingDown,
    },
    {
      label: 'Loss Prevented',
      value: `$${(lossSummary.lossPreventedValue ?? 0).toFixed(0)}`,
      sub: `${(lossSummary.lossPreventedKg ?? 0).toFixed(1)} kg saved`,
      color: '#0f7a4a',
      bg: 'linear-gradient(135deg, #ecfdf5 0%, #fff 100%)',
      icon: IconShieldCheck,
    },
    {
      label: 'Kit ROI',
      value: lossSummary.roi != null ? `${lossSummary.roi >= 0 ? '+' : ''}${Math.round(lossSummary.roi)}%` : '—',
      sub: lossSummary.roi != null && lossSummary.roi > 0 ? 'paying back' : 'building value',
      color: '#a67c2e',
      bg: 'linear-gradient(135deg, #fdf6e6 0%, #fff 100%)',
      icon: IconCoin,
    },
  ];

  return (
    <Group grow mb="md" gap="sm" align="stretch">
      {stats.map(s => (
        <Card
          key={s.label}
          radius="lg"
          padding="md"
          style={{
            background: s.bg,
            borderColor: 'var(--mantine-color-warm-ivory-2)',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <Box
            style={{
              position: 'absolute', top: -18, right: -18, width: 72, height: 72,
              borderRadius: '50%', background: `${s.color}0e`,
            }}
          />
          <Group gap="sm" wrap="nowrap" style={{ position: 'relative' }}>
            <Box
              w={38} h={38}
              style={{
                borderRadius: 11,
                background: '#ffffff',
                border: `1px solid ${s.color}18`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 2px 8px ${s.color}14`,
                flexShrink: 0,
              }}
            >
              <s.icon size={16} color={s.color} stroke={1.8} />
            </Box>
            <Box style={{ minWidth: 0, flex: 1 }}>
              <Text fz={9} fw={700} ff="'Space Mono', monospace" tt="uppercase" lts="0.06em" c="dimmed" lh={1}>
                {s.label}
              </Text>
              <Text size="lg" fw={800} lh={1.1} mt={4} style={{ letterSpacing: '-0.02em', color: s.color }}>
                {s.value}
              </Text>
              <Text fz={10} c="dimmed" mt={2} lh={1.2} truncate>{s.sub}</Text>
            </Box>
          </Group>
        </Card>
      ))}
    </Group>
  );
}

// ═══════════════════════════════════════════════════════════════
// Main Pipeline Board
// ═══════════════════════════════════════════════════════════════

export function LotPipeline() {
  const state = useStore();
  const navigate = useNavigate();
  const [newLotOpened, setNewLotOpened] = useState(false);
  const [advanceLot, setAdvanceLot] = useState<LotRecord | null>(null);
  const [reworkLot, setReworkLot] = useState<LotRecord | null>(null);

  const activeLots = useMemo(
    () => state.lots.filter(l => l.status === 'active' || l.status === 'paused'),
    [state.lots]
  );

  const completedLots = state.lots.filter(l => l.status === 'completed');

  // Group active lots by stage
  const lotsByStage = useMemo(() => {
    const groups: Record<string, LotRecord[]> = {};
    activeLots.forEach(lot => {
      const stage = lot.processingStage;
      if (!groups[stage]) groups[stage] = [];
      groups[stage].push(lot);
    });
    return groups;
  }, [activeLots]);

  // Only show columns for stages that have lots or are part of the pipeline
  const activeStages = useMemo(() => {
    const stages = new Set<ProcessingStage>();
    activeLots.forEach(lot => {
      (lot.enabledStages ?? ALL_STAGES).forEach(s => stages.add(s));
    });
    // Always show stages that currently have lots
    Object.keys(lotsByStage).forEach(s => stages.add(s as ProcessingStage));
    return ALL_STAGES.filter(s => stages.has(s));
  }, [activeLots, lotsByStage]);

  const advanceTarget = advanceLot
    ? (advanceLot.enabledStages ?? ALL_STAGES)[(advanceLot.enabledStages ?? ALL_STAGES).indexOf(advanceLot.processingStage) + 1] ?? null
    : null;

  return (
    <Box p={{ base: 'md', md: 'xl' }} style={{ minHeight: 'calc(100vh - 56px)', display: 'flex', flexDirection: 'column' }}>
      {/* Page Hero */}
      <Box style={{ flexShrink: 0 }} mb="md">
        <Card
          radius="xl"
          padding="lg"
          style={{
            background: 'linear-gradient(135deg, #1e3d2f 0%, #2d5a44 55%, #3a6b4f 100%)',
            border: 'none',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <Box
            style={{
              position: 'absolute', inset: 0,
              background: 'radial-gradient(600px 200px at 90% -20%, rgba(203,166,90,0.18), transparent 60%), radial-gradient(500px 300px at 0% 100%, rgba(255,255,255,0.06), transparent 60%)',
              pointerEvents: 'none',
            }}
          />
          <Group justify="space-between" align="flex-start" wrap="nowrap" style={{ position: 'relative' }}>
            <Box style={{ minWidth: 0, flex: 1 }}>
              <Group gap="xs" mb={6}>
                <Box
                  px={8} py={3}
                  style={{
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.12)',
                    border: '1px solid rgba(255,255,255,0.14)',
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    backdropFilter: 'blur(8px)',
                  }}
                >
                  <Box w={6} h={6} style={{ borderRadius: '50%', background: '#4ade80', boxShadow: '0 0 0 4px rgba(74,222,128,0.25)' }} />
                  <Text fz={10} fw={700} ff="'Space Mono', monospace" tt="uppercase" lts="0.06em" c="white">Live Pipeline</Text>
                </Box>
                <Text fz={10} c="white" style={{ opacity: 0.7 }} ff="'Space Mono', monospace">
                  {activeLots.length} active · {completedLots.length} done
                </Text>
              </Group>
              <Text size="xl" fw={800} c="white" lh={1.1} style={{ letterSpacing: '-0.02em' }}>
                Process Tracker
              </Text>
              <Text size="sm" c="white" mt={4} style={{ opacity: 0.78, maxWidth: 560 }} lh={1.4}>
                Drag-free Kanban — advance each lot through checkpoints, keep loss in the green band.
              </Text>
            </Box>
            <Group gap="sm" wrap="nowrap" style={{ flexShrink: 0 }}>
              <Button
                size="sm"
                radius="md"
                variant="white"
                color="forest-green"
                leftSection={<IconPlus size={16} />}
                styles={{ root: { fontWeight: 700, boxShadow: '0 4px 16px rgba(0,0,0,0.12)' } }}
                onClick={() => setNewLotOpened(true)}
              >
                New Lot
              </Button>
            </Group>
          </Group>
        </Card>

        <Box mt="md">
          <StatCards lossSummary={state.lossSummary} />
        </Box>
      </Box>

      {/* Kanban Board */}
      <Box style={{ flex: 1, minHeight: 0 }}>
        {activeLots.length === 0 && completedLots.length === 0 ? (
          <Card radius="xl" p="xl" style={{ textAlign: 'center', borderStyle: 'dashed', background: '#fff' }}>
            <Stack align="center" gap="md" py="md">
              <Box
                w={56} h={56}
                style={{
                  borderRadius: 16,
                  background: 'var(--mantine-color-warm-ivory-1)',
                  border: '1px solid var(--mantine-color-warm-ivory-3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <IconLeaf size={24} color="var(--mantine-color-forest-green-6)" />
              </Box>
              <Box>
                <Text size="sm" fw={700}>No lots yet — ready to start the season?</Text>
                <Text size="xs" c="dimmed" mt={4} maw={360} mx="auto">
                  Create your first lot to track weight loss, catch bad loss early, and keep yield in the green.
                </Text>
              </Box>
              <Button
                radius="md"
                color="forest-green"
                leftSection={<IconPlus size={16} />}
                onClick={() => setNewLotOpened(true)}
              >
                Create your first lot
              </Button>
            </Stack>
          </Card>
        ) : (
          <Box style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 8, scrollSnapType: 'x proximity' }}>
            {activeStages.map(stage => {
              const stageLots = lotsByStage[stage] ?? [];
              const colTint = stageLots.length > 0 ? '#ffffff' : 'var(--mantine-color-warm-ivory-0)';
              return (
                <Box
                  key={stage}
                  style={{
                    width: 268,
                    minWidth: 268,
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: 16,
                    background: colTint,
                    border: '1px solid var(--mantine-color-warm-ivory-3)',
                    boxShadow: '0 1px 2px rgba(30,61,47,0.04)',
                    overflow: 'hidden',
                    scrollSnapAlign: 'start',
                  }}
                >
                  {/* Column Header */}
                  <Box
                    p="sm"
                    style={{
                      flexShrink: 0,
                      background: 'linear-gradient(180deg, #ffffff 0%, var(--mantine-color-warm-ivory-0) 100%)',
                      borderBottom: '1px solid var(--mantine-color-warm-ivory-2)',
                    }}
                  >
                    <Group justify="space-between" wrap="nowrap">
                      <Group gap={8} wrap="nowrap">
                        <Box w={8} h={8} style={{ borderRadius: '50%', background: stageLots.length ? 'var(--mantine-color-forest-green-5)' : 'var(--mantine-color-warm-ivory-4)', flexShrink: 0 }} />
                        <Text size="xs" fw={700} tt="uppercase" lts="0.05em" style={{ letterSpacing: '0.06em' }}>
                          {STAGE_LABELS[stage]}
                        </Text>
                      </Group>
                      <Badge
                        size="xs"
                        variant={stageLots.length ? 'filled' : 'light'}
                        color={stageLots.length ? 'forest-green' : 'gray'}
                        radius="sm"
                        ff="'Space Mono', monospace"
                        styles={{ root: { fontWeight: 700 } }}
                      >
                        {stageLots.length}
                      </Badge>
                    </Group>
                    {stageLots.length > 0 && (
                      <Text fz={10} c="dimmed" ff="'Space Mono', monospace" mt={4}>
                        {stageLots.length} lot{stageLots.length > 1 ? 's' : ''} · tap to open
                      </Text>
                    )}
                  </Box>

                  {/* Column Cards */}
                  <ScrollArea p="xs" style={{ flex: 1 }} type="auto" offsetScrollbars>
                    <Stack gap="xs">
                      {stageLots.map(lot => (
                        <LotCard
                          key={lot.id}
                          lot={lot}
                          alerts={state.alerts as AlertRecord[]}
                          onClick={() => navigate(`/zones/${lot.id}`)}
                          onAdvance={() => setAdvanceLot(lot)}
                          onRework={() => setReworkLot(lot)}
                        />
                      ))}
                      {stageLots.length === 0 && (
                        <Text size="xs" c="dimmed" ta="center" py="xl">—</Text>
                      )}
                    </Stack>
                  </ScrollArea>
                </Box>
              );
            })}

            {/* Completed Column */}
            {completedLots.length > 0 && (
              <Box
                style={{
                  width: 248, minWidth: 248,
                  display: 'flex', flexDirection: 'column',
                  borderRadius: 'var(--mantine-radius-md)',
                  background: 'var(--mantine-color-gray-1)',
                  overflow: 'hidden',
                  opacity: 0.7,
                }}
              >
                <Box p="sm" style={{ flexShrink: 0 }}>
                  <Group justify="space-between">
                    <Text size="xs" fw={700} tt="uppercase" lts="0.04em">Completed</Text>
                    <Badge size="xs" variant="light" color="gray" ff="'Space Mono', monospace">
                      {completedLots.length}
                    </Badge>
                  </Group>
                </Box>
                <Divider color="gray.3" />
                <ScrollArea p="xs" style={{ flex: 1 }} type="auto" offsetScrollbars>
                  <Stack gap="xs">
                    {completedLots.map(lot => (
                      <Card
                        key={lot.id}
                        withBorder
                        padding="sm"
                        style={{ cursor: 'pointer' }}
                        onClick={() => navigate(`/zones/${lot.id}`)}
                      >
                        <Group gap="xs">
                          <IconCircleCheck size={14} color="var(--mantine-color-gray-5)" />
                          <Box style={{ flex: 1, minWidth: 0 }}>
                            <Text size="xs" fw={600} truncate>{lot.name}</Text>
                            <Text size="xs" c="dimmed">
                              {lot.goodLossKg != null && lot.initialWeightKg != null
                                ? `Yield: ${((lot.initialWeightKg - (lot.goodLossKg + (lot.badLossKg ?? 0))) / lot.initialWeightKg * 100).toFixed(1)}%`
                                : '—'}
                            </Text>
                          </Box>
                        </Group>
                      </Card>
                    ))}
                  </Stack>
                </ScrollArea>
              </Box>
            )}
          </Box>
        )}
      </Box>

      {/* Modals */}
      <LotCreationWizard
        opened={newLotOpened || state.demo.openNewBatch}
        onClose={() => { if (!state.demo.active) setNewLotOpened(false); }}
        onCreated={(lotId) => {
          setNewLotOpened(false);
          navigate(`/zones/${lotId}`);
        }}
      />

      {advanceLot && advanceTarget && (
        <StageCheckpointModal
          opened={!!advanceLot}
          onClose={() => setAdvanceLot(null)}
          lot={advanceLot}
          fromStage={advanceLot.processingStage}
          toStage={advanceTarget}
        />
      )}

      {reworkLot && (
        <ReworkModal
          opened={!!reworkLot}
          onClose={() => setReworkLot(null)}
          lot={reworkLot}
          currentStage={reworkLot.processingStage}
        />
      )}
    </Box>
  );
}
