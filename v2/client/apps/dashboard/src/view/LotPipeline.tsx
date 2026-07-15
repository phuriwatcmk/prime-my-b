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
  IconCircleCheck, IconChartBar, IconCoin,
  IconShieldCheck, IconClock,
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
// Lot Card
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

  return (
    <Card
      withBorder
      padding="sm"
      style={{
        cursor: 'pointer',
        borderLeft: `3px solid var(--mantine-color-${borderColor}-5)`,
        transition: 'box-shadow 0.15s',
      }}
      onClick={onClick}
      onMouseEnter={(e) => { e.currentTarget.style.boxShadow = 'var(--mantine-shadow-sm)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
    >
      <Stack gap="xs">
        <Group justify="space-between" wrap="nowrap">
          <Box style={{ flex: 1, minWidth: 0 }}>
            <Text size="xs" fw={600} truncate>{lot.name}</Text>
            <Text size="xs" c="dimmed" truncate>
              {lot.coffeeVariety ?? ''} {lot.coffeeVariety ? '·' : ''} {lot.processType}
            </Text>
          </Box>
          <Badge size="xs" variant="filled" color={PROCESS_COLORS[lot.processType]} tt="capitalize">
            {lot.processType}
          </Badge>
        </Group>

        {/* Weight bar */}
        {lot.initialWeightKg != null && lot.initialWeightKg > 0 && lot.latestWeight != null && (
          <Box>
            <Group gap={4} mb={2}>
              <Text fz={8} c="dimmed" ff="'Space Mono', monospace">
                {lot.latestWeight.toFixed(1)} / {lot.initialWeightKg.toFixed(1)} kg
              </Text>
              {lot.badLossKg != null && lot.badLossKg > 0 && (
                <Badge size="xs" color="red" variant="light" ff="'Space Mono', monospace" fz={8}>
                  +{lot.badLossKg.toFixed(1)}kg loss
                </Badge>
              )}
            </Group>
            <Box style={{ display: 'flex', height: 4, borderRadius: 2, overflow: 'hidden', background: 'var(--mantine-color-gray-3)' }}>
              <Box style={{
                width: `${Math.min(100, (lot.latestWeight / lot.initialWeightKg) * 100)}%`,
                background: lot.badLossKg != null && lot.badLossKg > 0 ? 'var(--mantine-color-red-4)' : 'var(--mantine-color-forest-green-4)',
                borderRadius: 2,
              }} />
            </Box>
          </Box>
        )}

        {/* Alert badges */}
        {(counts.red > 0 || counts.yellow > 0) && (
          <Group gap={4}>
            {counts.red > 0 && (
              <Badge size="xs" color="red" variant="filled" leftSection={<IconAlertTriangle size={8} />} ff="'Space Mono', monospace">
                {counts.red}
              </Badge>
            )}
            {counts.yellow > 0 && (
              <Badge size="xs" color="yellow" variant="filled" ff="'Space Mono', monospace">
                {counts.yellow}
              </Badge>
            )}
          </Group>
        )}

        {/* Action buttons — advance / rework */}
        <Group justify="space-between" mt={4}>
          <Box>
            {canRework && (
              <Tooltip label="Send back to previous stage">
                <ActionIcon size="xs" variant="subtle" color="yellow" onClick={(e) => { e.stopPropagation(); onRework(); }}>
                  <IconArrowBack size={12} />
                </ActionIcon>
              </Tooltip>
            )}
          </Box>
          {!isLastStage && lot.status !== 'completed' && (
            <Button
              size="compact-xs"
              variant="light"
              color="forest-green"
              rightSection={<IconArrowRight size={12} />}
              onClick={(e) => { e.stopPropagation(); onAdvance(); }}
            >
              Complete Stage
            </Button>
          )}
        </Group>
      </Stack>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════
// Stat Cards Header
// ═══════════════════════════════════════════════════════════════

function StatCards({ lossSummary }: { lossSummary: any }) {
  if (!lossSummary) return null;

  const stats = [
    { label: 'Value at Risk', value: `$${lossSummary.lossValueEstimate?.toFixed(2) ?? '0.00'}`, color: 'red', icon: IconAlertTriangle },
    { label: 'Loss to Date', value: `${lossSummary.badLossKg?.toFixed(1) ?? '0'} kg`, color: 'orange', icon: IconChartBar },
    { label: 'Loss Prevented', value: `$${lossSummary.lossPreventedValue?.toFixed(2) ?? '0.00'}`, color: 'green', icon: IconShieldCheck },
    { label: 'Kit ROI', value: `${lossSummary.roi != null ? `${lossSummary.roi >= 0 ? '+' : ''}${Math.round(lossSummary.roi)}%` : '—'}`, color: 'gold', icon: IconCoin },
  ];

  return (
    <Group grow mb="md">
      {stats.map(s => (
        <Card key={s.label} withBorder padding="sm" bg={`${s.color}.0`}>
          <Group gap="xs">
            <ThemeIcon size="sm" variant="light" color={s.color}>
              <s.icon size={14} />
            </ThemeIcon>
            <Box>
              <Text fz={9} c="dimmed" ff="'Space Mono', monospace" tt="uppercase">{s.label}</Text>
              <Text size="sm" fw={700} c={`${s.color}.8`}>{s.value}</Text>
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
    <Box p="md" style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Header */}
      <Box style={{ flexShrink: 0 }}>
        <Group justify="space-between" mb="md">
          <Box>
            <Text size="xl" fw={800}>Process Tracker</Text>
            <Text size="xs" c="dimmed" ff="'Space Mono', monospace">
              {activeLots.length} active lots · {completedLots.length} completed
            </Text>
          </Box>
          <Button
            size="sm"
            bg="forest-green.6"
            leftSection={<IconPlus size={16} />}
            onClick={() => setNewLotOpened(true)}
          >
            New Lot
          </Button>
        </Group>

        <StatCards lossSummary={state.lossSummary} />
      </Box>

      {/* Kanban Board */}
      <Box style={{ flex: 1, overflowX: 'auto', overflowY: 'hidden', minHeight: 0 }}>
        {activeLots.length === 0 && completedLots.length === 0 ? (
          <Card withBorder p="xl" style={{ textAlign: 'center' }}>
            <Stack align="center" gap="sm">
              <IconClock size={40} color="var(--mantine-color-dimmed)" opacity={0.4} />
              <Text size="sm" c="dimmed">No lots yet</Text>
              <Button
                variant="outline"
                color="forest-green"
                onClick={() => setNewLotOpened(true)}
              >
                Create your first lot
              </Button>
            </Stack>
          </Card>
        ) : (
          <Box style={{ display: 'flex', gap: 12, height: '100%', minWidth: activeStages.length * 260 }}>
            {activeStages.map(stage => {
              const stageLots = lotsByStage[stage] ?? [];
              return (
                <Box
                  key={stage}
                  style={{
                    width: 248,
                    minWidth: 248,
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: 'var(--mantine-radius-md)',
                    background: 'var(--mantine-color-warm-ivory-1)',
                    overflow: 'hidden',
                  }}
                >
                  {/* Column Header */}
                  <Box p="sm" style={{ flexShrink: 0 }}>
                    <Group justify="space-between">
                      <Text size="xs" fw={700} tt="uppercase" lts="0.04em">
                        {STAGE_LABELS[stage]}
                      </Text>
                      <Badge size="xs" variant="light" ff="'Space Mono', monospace">
                        {stageLots.length}
                      </Badge>
                    </Group>
                  </Box>
                  <Divider color="warm-ivory.3" />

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
