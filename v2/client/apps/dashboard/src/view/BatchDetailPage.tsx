// ─── Stage Monitor (Lot Detail) ───────────────────────────────
// Stage-focused dashboard: mini pipeline, context-aware sensor cards,
// weight comparison, stage advancement, alerts, and readings.

import {
  Card, Text, Group, Badge, Stack, Box, Center, Grid,
  SimpleGrid, Skeleton, Button,
  Progress, Divider, ActionIcon, Tooltip as MantineTooltip,
  NumberInput, Modal, Textarea, Select, ThemeIcon, Anchor,
} from '@mantine/core';
import {
  IconArrowLeft, IconBolt, IconFlask,
  IconThermometer, IconWeight, IconWind, IconDroplets,
  IconCloudRain, IconArrowRight, IconCircleCheck, IconAlertTriangle,
  IconHistory, IconPencil, IconStar, IconBookmark,
} from '@tabler/icons-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { AlertGuidelineButton } from './AlertGuidelineModal';
import { AlertDetailCard } from './AlertDetailCard';
import { EditBatchModal } from './EditBatchModal';
import { BatchReadingHistory } from './readings/BatchReadingHistory';
import {
  analysisTimestamp,
  getLatestAnalysis,
  getPastAnalysisHistory,
} from './analysisDisplay';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore, dispatch } from '../state/store';
import { createEffects, type Effects } from '../effects';
import { classifyLoss, expectedWeightAtStage, lossValueAtRisk } from '../effects/lossEngine';
import type {
  LotRecord, ProcessingStage, LossCategory,
} from '../state/Model';
import {
  ALL_STAGES, STAGE_LABELS, LOSS_CATEGORY_LABELS,
} from '../state/Model';

const effects: Effects = createEffects(dispatch as any);

// ─── Sensor Card ──────────────────────────────────────────────
function SensorCard({ icon: Icon, label, value, unit, warn }: {
  icon: React.ElementType;
  label: string;
  value?: string | null;
  unit: string;
  warn?: boolean;
}) {
  return (
    <Card withBorder padding="md">
      <Group gap="xs" mb={4}>
        <Icon size={14} color="var(--mantine-color-dimmed)" />
        <Text fz={9} ff="'Space Mono', monospace" c="dimmed" tt="uppercase">{label}</Text>
      </Group>
      <Text
        size="xl"
        fw={800}
        ff="'Space Mono', monospace"
        c={warn ? 'red.6' : undefined}
      >
        {value ?? '—'}
        {value && (
          <Text component="span" size="sm" c="dimmed" ml={4}>{unit}</Text>
        )}
      </Text>
    </Card>
  );
}

// ─── Risk Config ──────────────────────────────────────────────
const RISK_CONFIG: Record<string, { color: string; label: string }> = {
  safe: { color: 'green.6', label: 'Safe' },
  caution: { color: 'yellow.6', label: 'Caution' },
  warning: { color: 'orange.6', label: 'Warning' },
  critical: { color: 'red.6', label: 'Critical' },
};

// ─── Custom Chart Tooltip ─────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <Box
      bg="white"
      p="sm"
      style={{
        border: '1px solid var(--mantine-color-warm-ivory-4)',
        borderRadius: 'var(--mantine-radius-sm)',
        boxShadow: 'var(--mantine-shadow-sm)',
        fontSize: 11,
      }}
    >
      <Text fz={10} c="dimmed" ff="'Space Mono', monospace" mb={4}>{label}</Text>
      {payload.map((entry: any) => (
        <Group key={entry.dataKey} gap={4}>
          <Box w={8} h={8} bg={entry.color} style={{ borderRadius: '50%' }} />
          <Text fz={11} ff="'Space Mono', monospace">
            {entry.dataKey}: {entry.value?.toFixed(entry.dataKey === 'pH' ? 2 : 1) ?? '—'}
          </Text>
        </Group>
      ))}
    </Box>
  );
}

export function BatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const state = useStore();
  const [batch, setBatch] = useState<LotRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [showAnalysisHistory, setShowAnalysisHistory] = useState(false);
  const [editBatchOpened, setEditBatchOpened] = useState(false);
  const [cuppingScore, setCuppingScore] = useState<number | string>('');
  const [editingScore, setEditingScore] = useState(false);
  const [savingScore, setSavingScore] = useState(false);
  const [savingRecipe, setSavingRecipe] = useState(false);
  // ── Stage advancement ──
  const [advanceOpened, setAdvanceOpened] = useState(false);
  const [advanceWeight, setAdvanceWeight] = useState<number | ''>('');
  const [advancingStage, setAdvancingStage] = useState(false);
  const [lossCategory, setLossCategory] = useState<LossCategory | ''>('');
  const [lossWeight, setLossWeight] = useState<number | ''>('');
  const [lossNotes, setLossNotes] = useState('');

  useEffect(() => {
    if (id) {
      dispatch({ type: 'batch/SELECT', payload: { batchId: id } });
      effects.fetchBatch(id).then(b => {
        setBatch(b);
        setLoading(false);
      });
      effects.fetchAnalysis(id);
      effects.fetchAnalysisHistory(id);
      effects.fetchReadings(id);
    }
  }, [id]);

  // ── Handlers ────────────────────────────────────────────────

  const handleAnalyze = async () => {
    if (!id) return;
    setAnalyzing(true);
    await effects.triggerAnalysis(id);
    setAnalyzing(false);
  };

  const handleComplete = async () => {
    if (!id) return;
    await effects.completeBatch(id);
    const updated = await effects.fetchBatch(id);
    if (updated) setBatch(updated);
  };

  const handleSubmitCuppingScore = async () => {
    if (!id || !cuppingScore) return;
    setSavingScore(true);
    await effects.submitCuppingScore(id, Number(cuppingScore));
    const updated = await effects.fetchBatch(id);
    if (updated) setBatch(updated);
    setSavingScore(false);
    setEditingScore(false);
  };

  const handleSaveRecipe = async () => {
    if (!id) return;
    setSavingRecipe(true);
    await effects.saveRecipe(id);
    setSavingRecipe(false);
  };

  if (loading) {
    return (
      <Box p="xl" maw={1000} mx="auto">
        <Stack gap="md">
          <Skeleton height={32} w={200} />
          <SimpleGrid cols={4}>
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} height={80} />)}
          </SimpleGrid>
          <Skeleton height={280} />
        </Stack>
      </Box>
    );
  }

  if (!batch) {
    return (
      <Box p="xl" ta="center">
        <Text c="dimmed">Lot not found.</Text>
        <Button variant="outline" mt="md" onClick={() => navigate('/')}>
          Back to pipeline
        </Button>
      </Box>
    );
  }

  const analysisHistory = state.analysisHistory;
  const latestAnalysis = getLatestAnalysis(state.batchAnalysis, analysisHistory);
  const pastAnalysisHistory = getPastAnalysisHistory(state.batchAnalysis, analysisHistory);
  const analysisFromArchive = !state.batchAnalysis && latestAnalysis != null;
  const readings = state.readings;
  const batchAlertHistory = state.alerts
    .filter(a => a.batch === id)
    .sort((a, b) => {
      if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
      return new Date(b.created).getTime() - new Date(a.created).getTime();
    });
  const unackBatchAlerts = batchAlertHistory.filter(a => !a.resolved);

  const formatAnalysisDate = (entry: { createdAt?: string; created?: string }) => {
    const raw = analysisTimestamp(entry);
    return raw ? new Date(raw).toLocaleString() : '—';
  };

  // ── Stage advancement logic ──
  const enabledStages = batch.enabledStages ?? ALL_STAGES;
  const currentStageIdx = enabledStages.indexOf(batch.processingStage);
  const nextStage = currentStageIdx >= 0 && currentStageIdx < enabledStages.length - 1
    ? enabledStages[currentStageIdx + 1]
    : null;
  const canAdvance = nextStage != null && batch.status === 'active';

  const expectedAtStage = batch.initialWeightKg
    ? expectedWeightAtStage(batch.initialWeightKg, batch.processingStage, batch.processType)
    : 0;

  const handleAdvance = async () => {
    if (!id || !nextStage || advanceWeight === '' || advancingStage) return;
    setAdvancingStage(true);

    await effects.advanceLotStage(id, batch.processingStage, nextStage, Number(advanceWeight));

    // Log loss event if bad loss detected
    const lossResult = classifyLoss(Number(advanceWeight), expectedAtStage);
    if (lossResult.badLossKg > 0 && lossCategory) {
      await effects.recordLossEvent({
        batchId: id,
        stage: batch.processingStage,
        category: lossCategory,
        weightKg: Number(lossWeight) || lossResult.badLossKg,
        value: batch.pricePerKg
          ? lossValueAtRisk(batch.initialWeightKg ?? 0, Number(lossWeight) || lossResult.badLossKg, batch.pricePerKg, batch.processType)
          : 0,
        notes: lossNotes || undefined,
      });
    }

    // Refresh
    const updated = await effects.fetchLot(id);
    if (updated) setBatch(updated);
    setAdvanceOpened(false);
    setAdvanceWeight('');
    setLossCategory('');
    setLossWeight('');
    setLossNotes('');
    setAdvancingStage(false);
  };

  // ── Auto-advance state for modal ──
  const advanceLossResult = advanceWeight !== ''
    ? classifyLoss(Number(advanceWeight), expectedAtStage)
    : { goodLossKg: 0, badLossKg: 0 };
  const showLossWarning = advanceLossResult.badLossKg > 0;

  // Build chart data from readings (reversed so oldest → newest)
  const chartData = [...readings]
    .reverse()
    .map((r: any) => ({
      time: new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      pH: r.ph ?? null,
      Temp: r.temperature ?? null,
    }));

  return (
    <Box p="xl" maw={1100} mx="auto">
      <Stack gap="lg">
        {/* Header */}
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Group gap="md" align="flex-start">
              <ActionIcon
                variant="subtle" color="gray" size="sm"
                mt={4}
                onClick={() => navigate('/')}
              >
                <IconArrowLeft size={16} />
              </ActionIcon>
            <Box>
              <Group gap="xs" mb={4} align="center">
                <Text size="xl" fw={800}>{batch.name}</Text>
                <MantineTooltip label="Edit name & notes">
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    size="sm"
                    onClick={() => setEditBatchOpened(true)}
                  >
                    <IconPencil size={16} />
                  </ActionIcon>
                </MantineTooltip>
                <Badge size="xs" variant="outline" tt="capitalize" ff="'Space Mono', monospace">
                  {batch.processType}
                </Badge>
                <Badge
                  size="xs"
                  variant={batch.status === 'active' ? 'filled' : 'light'}
                  color={batch.status === 'active' ? 'green' : 'gray'}
                  tt="capitalize"
                >
                  {batch.status}
                </Badge>
              </Group>
              {batch.coffeeVariety && (
                <Text size="sm" c="dimmed">{batch.coffeeVariety}</Text>
              )}
              <Text size="xs" c="dimmed" ff="'Space Mono', monospace">
                Started {new Date(batch.startedAt).toLocaleString()}
              </Text>
            </Box>
          </Group>
          <Group gap="xs">
            <Button
              size="xs"
              variant="outline"
              leftSection={<IconBolt size={14} />}
              loading={analyzing}
              onClick={handleAnalyze}
            >
              Analyze
            </Button>
            {canAdvance && (
              <Button
                size="xs"
                variant="filled"
                bg="forest-green.6"
                rightSection={<IconArrowRight size={14} />}
                onClick={() => {
                  setAdvanceWeight(batch.latestWeight ?? '');
                  setAdvanceOpened(true);
                }}
              >
                Complete Stage
              </Button>
            )}
            {batch.status === 'active' && !canAdvance && (
              <Button
                size="xs"
                variant="light"
                onClick={handleComplete}
              >
                Finish Lot
              </Button>
            )}
          </Group>
        </Group>

        {/* Mini Pipeline Tracker */}
        <Card withBorder padding="sm">
          <Group gap={0} style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
            {enabledStages.map((stage, idx) => {
              const isCompleted = idx < currentStageIdx;
              const isCurrent = idx === currentStageIdx;
              const isFuture = idx > currentStageIdx;
              return (
                <Group key={stage} gap={0} style={{ flexShrink: 0 }}>
                  <Box
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '2px 8px',
                      borderRadius: 'var(--mantine-radius-sm)',
                      background: isCurrent ? 'var(--mantine-color-forest-green-1)' : 'transparent',
                    }}
                  >
                    {isCompleted ? (
                      <IconCircleCheck size={14} color="var(--mantine-color-forest-green-6)" />
                    ) : isCurrent ? (
                      <Badge size="xs" color="forest-green" variant="filled" style={{ minWidth: 14, height: 14, padding: 0 }}>
                        {idx + 1}
                      </Badge>
                    ) : (
                      <Text fz={11} c="dimmed" ff="'Space Mono', monospace">{idx + 1}</Text>
                    )}
                    <Text
                      size="xs"
                      fw={isCurrent ? 600 : 400}
                      c={isFuture ? 'dimmed' : undefined}
                      truncate
                      maw={100}
                    >
                      {STAGE_LABELS[stage]}
                    </Text>
                  </Box>
                  {idx < enabledStages.length - 1 && (
                    <Box
                      style={{
                        width: 20,
                        height: 1,
                        background: isCompleted
                          ? 'var(--mantine-color-forest-green-4)'
                          : 'var(--mantine-color-gray-3)',
                        flexShrink: 0,
                        margin: '0 2px',
                      }}
                    />
                  )}
                </Group>
              );
            })}
          </Group>
        </Card>

        {/* Live Sensors — stage-aware */}
        <SimpleGrid cols={{ base: 2, md: 4 }} spacing="sm">
          {/* Weight — always shown */}
          <SensorCard
            icon={IconWeight}
            label="Weight"
            value={batch.latestWeight?.toFixed(2)}
            unit="kg"
          />
          {/* pH — fermentation / washed / anaerobic */}
          {(batch.processingStage === 'fermentation' || batch.processType === 'washed' || batch.processType === 'anaerobic') && (
            <SensorCard
              icon={IconFlask}
              label="pH"
              value={batch.latestPh?.toFixed(2)}
              unit=""
              warn={batch.latestPh != null && batch.latestPh < 4.2}
            />
          )}
          {/* Temperature — fermentation, drying, storage, cherry_reception */}
          {(['fermentation', 'drying', 'storage', 'cherry_reception'] as ProcessingStage[]).includes(batch.processingStage) && (
            <SensorCard
              icon={IconThermometer}
              label="Temperature"
              value={batch.latestTemp?.toFixed(1)}
              unit="°C"
              warn={batch.latestTemp != null && batch.latestTemp > 30}
            />
          )}
          {/* Humidity — drying, storage, stabilization */}
          {(['drying', 'storage', 'stabilization'] as ProcessingStage[]).includes(batch.processingStage) && (
            <SensorCard
              icon={IconDroplets}
              label="Humidity"
              value={batch.humidityPercent?.toFixed(0)}
              unit="%"
              warn={batch.humidityPercent != null && batch.humidityPercent > 65}
            />
          )}
          {/* Rain — drying stage */}
          {batch.processingStage === 'drying' && (
            <SensorCard
              icon={IconCloudRain}
              label="Rain"
              value={batch.rainDetected ? 'YES' : 'No'}
              unit=""
              warn={batch.rainDetected}
            />
          )}
          {/* CO2 — anaerobic */}
          {batch.processType === 'anaerobic' && (
            <SensorCard
              icon={IconWind}
              label="CO₂"
              value={batch.latestCo2?.toFixed(1)}
              unit="%"
              warn={batch.latestCo2 != null && batch.latestCo2 > 70}
            />
          )}
          {/* Expected weight comparison */}
          {batch.initialWeightKg != null && batch.initialWeightKg > 0 && (
            <SensorCard
              icon={IconWeight}
              label="Target Weight"
              value={expectedAtStage.toFixed(1)}
              unit="kg"
              warn={batch.latestWeight != null && batch.latestWeight < expectedAtStage * 0.95}
            />
          )}
        </SimpleGrid>

        <Grid gutter="lg">
          {/* Left Column (2/3) */}
          <Grid.Col span={{ base: 12, lg: 8 }}>
            <Stack gap="lg">
              {/* pH & Temperature Chart */}
              <Card withBorder>
                <Card.Section withBorder inheritPadding py="xs">
                  <Group justify="space-between">
                    <Text size="xs" ff="'Space Mono', monospace" c="dimmed" tt="uppercase" lts="0.06em">
                      pH & Temperature
                    </Text>
                    <Group gap="md">
                      <Group gap={4}>
                        <Box w={12} h={3} bg="forest-green.6" style={{ borderRadius: 2 }} />
                        <Text fz={9} c="dimmed" ff="'Space Mono', monospace">pH</Text>
                      </Group>
                      <Group gap={4}>
                        <Box w={12} h={3} bg="orange.5" style={{ borderRadius: 2 }} />
                        <Text fz={9} c="dimmed" ff="'Space Mono', monospace">°C</Text>
                      </Group>
                    </Group>
                  </Group>
                </Card.Section>

                {readings.length === 0 ? (
                  <Box h={220} bg="warm-ivory.1" style={{ borderRadius: 'var(--mantine-radius-md)', marginTop: 4 }}>
                    <Center h="100%">
                      <Text size="sm" c="dimmed">No sensor data yet</Text>
                    </Center>
                  </Box>
                ) : (
                  <Box mt={4}>
                    <ResponsiveContainer width="100%" height={240}>
                      <LineChart
                        data={chartData}
                        margin={{ top: 8, right: 16, left: -8, bottom: 4 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="var(--mantine-color-warm-ivory-4)"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="time"
                          tick={{ fontSize: 10, fill: 'var(--mantine-color-dimmed)' }}
                          tickLine={false}
                          axisLine={{ stroke: 'var(--mantine-color-warm-ivory-4)' }}
                          interval="preserveStartEnd"
                        />
                        <YAxis
                          yAxisId="ph"
                          tick={{ fontSize: 10, fill: 'var(--mantine-color-forest-green-6)' }}
                          tickLine={false}
                          axisLine={false}
                          domain={['dataMin - 0.3', 'dataMax + 0.3']}
                          tickFormatter={(v: number) => v.toFixed(1)}
                        />
                        <YAxis
                          yAxisId="temp"
                          orientation="right"
                          tick={{ fontSize: 10, fill: 'var(--mantine-color-orange-5)' }}
                          tickLine={false}
                          axisLine={false}
                          domain={['dataMin - 2', 'dataMax + 2']}
                          tickFormatter={(v: number) => v.toFixed(0)}
                        />
                        <Tooltip content={<ChartTooltip />} />
                        <Line
                          yAxisId="ph"
                          type="monotone"
                          dataKey="pH"
                          stroke="var(--mantine-color-forest-green-6)"
                          strokeWidth={2}
                          dot={{ r: 3, fill: 'var(--mantine-color-forest-green-6)', strokeWidth: 0 }}
                          activeDot={{ r: 5, fill: 'var(--mantine-color-forest-green-6)', stroke: 'white', strokeWidth: 2 }}
                        />
                        <Line
                          yAxisId="temp"
                          type="monotone"
                          dataKey="Temp"
                          stroke="var(--mantine-color-orange-5)"
                          strokeWidth={2}
                          strokeDasharray="6 3"
                          dot={{ r: 3, fill: 'var(--mantine-color-orange-5)', strokeWidth: 0 }}
                          activeDot={{ r: 5, fill: 'var(--mantine-color-orange-5)', stroke: 'white', strokeWidth: 2 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </Card>

              {id && (
                <BatchReadingHistory
                  batchId={id}
                  maxRows={20}
                  hint={
                    <Text size="xs" c="dimmed" mt={4}>
                      To record readings, use{' '}
                      <Anchor component={Link} to={`/demo/${id}`} size="xs">
                        Sensor Demo
                      </Anchor>
                    </Text>
                  }
                />
              )}
            </Stack>
          </Grid.Col>

          {/* Right Column (1/3) */}
          <Grid.Col span={{ base: 12, lg: 4 }}>
            <Stack gap="lg">
              {/* AI Analysis */}
              <Card withBorder>
                <Group justify="space-between" mb="md">
                  <Text size="xs" ff="'Space Mono', monospace" c="dimmed" tt="uppercase" lts="0.06em">
                    AI Analysis
                  </Text>
                  <Group gap="xs">
                    {pastAnalysisHistory.length > 0 && (
                      <Button
                        size="compact-xs"
                        variant={showAnalysisHistory ? 'light' : 'subtle'}
                        color="gray"
                        leftSection={<IconHistory size={12} />}
                        onClick={() => setShowAnalysisHistory(v => !v)}
                      >
                        History ({pastAnalysisHistory.length})
                      </Button>
                    )}
                    {latestAnalysis && (
                      <Badge
                        size="xs"
                        variant="light"
                        color={RISK_CONFIG[latestAnalysis.riskLevel]?.color.split('.')[0] ?? 'green'}
                      >
                        {RISK_CONFIG[latestAnalysis.riskLevel]?.label ?? 'Safe'}
                      </Badge>
                    )}
                  </Group>
                </Group>

                {!latestAnalysis ? (
                  <Center py="lg">
                    <Stack align="center">
                      <IconBolt size={24} color="var(--mantine-color-dimmed)" opacity={0.4} />
                      <Text size="xs" c="dimmed">No analysis yet</Text>
                      <Group gap="xs">
                        <Button size="xs" variant="outline" onClick={handleAnalyze} loading={analyzing}>
                          Run Analysis
                        </Button>
                        <Button
                          component={Link}
                          to={`/zones/${id}/analysis`}
                          size="xs"
                          variant="subtle"
                          color="gray"
                        >
                          Open Page
                        </Button>
                      </Group>
                    </Stack>
                  </Center>
                ) : (
                  <Stack gap="md">
                    {analysisFromArchive && (
                      <Text size="xs" c="dimmed" ff="'Space Mono', monospace">
                        Latest archived report
                      </Text>
                    )}
                    <Box>
                      <Group justify="space-between" mb={6}>
                        <Text size="xs" fw={600}>{latestAnalysis.stage}</Text>
                        <Text size="xs" ff="'Space Mono', monospace" c="dimmed">
                          {latestAnalysis.stageNumber}/{latestAnalysis.totalStages}
                        </Text>
                      </Group>
                      <Progress
                        value={(latestAnalysis.stageNumber / latestAnalysis.totalStages) * 100}
                        color="forest-green"
                        size="sm"
                        radius="md"
                      />
                    </Box>

                    {latestAnalysis.estimatedHoursRemaining != null && (
                      <Group justify="space-between">
                        <Text size="xs" c="dimmed">Est. remaining</Text>
                        <Text size="xs" fw={700} ff="'Space Mono', monospace">
                          {latestAnalysis.estimatedHoursRemaining.toFixed(1)}h
                        </Text>
                      </Group>
                    )}

                    {latestAnalysis.predictedScore != null && (
                      <Group justify="space-between">
                        <Text size="xs" c="dimmed">Predicted score</Text>
                        <Text size="md" fw={800} c="muted-gold.6" ff="'Space Mono', monospace">
                          {latestAnalysis.predictedScore.toFixed(1)}
                        </Text>
                      </Group>
                    )}

                    <Divider />

                    <Text size="xs" c="dimmed" lh={1.6}>
                      {latestAnalysis.recommendation}
                    </Text>

                    {analysisTimestamp(latestAnalysis) && (
                      <Text fz={9} c="dimmed" ff="'Space Mono', monospace" opacity={0.6}>
                        Updated {formatAnalysisDate(latestAnalysis)}
                      </Text>
                    )}

                    <Group gap="xs">
                      <Button
                        size="xs"
                        variant="outline"
                        leftSection={<IconBolt size={14} />}
                        loading={analyzing}
                        onClick={handleAnalyze}
                        style={{ flex: 1 }}
                      >
                        Re-run
                      </Button>
                      <Button
                        component={Link}
                        to={`/zones/${id}/analysis`}
                        size="xs"
                        variant="filled"
                        color="forest-green"
                        style={{ flex: 1 }}
                      >
                        Full Report
                      </Button>
                    </Group>
                  </Stack>
                )}

                {showAnalysisHistory && pastAnalysisHistory.length > 0 && (
                  <>
                    <Divider my="md" />
                    <Text size="xs" ff="'Space Mono', monospace" c="dimmed" tt="uppercase" lts="0.06em" mb="sm">
                      Past Reports
                    </Text>
                    <Stack gap="sm">
                      {pastAnalysisHistory.map(entry => (
                        <Box
                          key={entry.id}
                          p="sm"
                          bg="warm-ivory.0"
                          style={{ borderRadius: 'var(--mantine-radius-sm)' }}
                        >
                          <Group justify="space-between" mb={4}>
                            <Text size="xs" fw={600}>{entry.stage}</Text>
                            <Badge
                              size="xs"
                              variant="light"
                              color={RISK_CONFIG[entry.riskLevel]?.color.split('.')[0] ?? 'gray'}
                            >
                              {RISK_CONFIG[entry.riskLevel]?.label ?? entry.riskLevel}
                            </Badge>
                          </Group>
                          <Text size="xs" c="dimmed" lh={1.5} lineClamp={3}>
                            {entry.recommendation}
                          </Text>
                          <Text fz={9} c="dimmed" ff="'Space Mono', monospace" mt={6} opacity={0.7}>
                            {formatAnalysisDate(entry)}
                          </Text>
                        </Box>
                      ))}
                    </Stack>
                  </>
                )}
              </Card>

              {/* Alerts */}
              <Card withBorder>
                <Group justify="space-between" mb="md">
                  <Group gap="xs">
                    <Text size="xs" ff="'Space Mono', monospace" c="dimmed" tt="uppercase" lts="0.06em">
                      Alerts
                    </Text>
                    <AlertGuidelineButton size={13} />
                  </Group>
                  {unackBatchAlerts.length > 0 && (
                    <Badge size="xs" color="red" variant="filled" circle>
                      {unackBatchAlerts.length}
                    </Badge>
                  )}
                </Group>

                {batchAlertHistory.length === 0 ? (
                  <Text size="xs" c="dimmed" ta="center" py="sm">No alerts</Text>
                ) : (
                  <Stack gap="xs">
                    {batchAlertHistory.map(alert => (
                      <AlertDetailCard
                        key={alert.id}
                        alert={alert}
                        showAck
                        onAck={() => effects.resolveAlert(alert.id)}
                      />
                    ))}
                  </Stack>
                )}
              </Card>

              {/* Batch Details */}
              <Card withBorder>
                <Group justify="space-between" mb="md">
                  <Text size="xs" ff="'Space Mono', monospace" c="dimmed" tt="uppercase" lts="0.06em">
                    Details
                  </Text>
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    size="sm"
                    onClick={() => setEditBatchOpened(true)}
                  >
                    <IconPencil size={14} />
                  </ActionIcon>
                </Group>
                <Stack gap="sm">
                  {batch.targetFlavorProfile && (
                    <Box>
                      <Text size="xs" c="dimmed">Target flavor</Text>
                      <Text size="xs" fw={500}>{batch.targetFlavorProfile}</Text>
                    </Box>
                  )}
                  {batch.ambientTemp != null && (
                    <Box>
                      <Text size="xs" c="dimmed">Ambient temp</Text>
                      <Text size="xs" fw={700} ff="'Space Mono', monospace">{batch.ambientTemp}°C</Text>
                    </Box>
                  )}
                  <Box>
                    <Text size="xs" c="dimmed">Notes</Text>
                    <Text size="xs" lh={1.6} c={batch.notes ? undefined : 'dimmed'}>
                      {batch.notes || 'No notes yet'}
                    </Text>
                  </Box>
                </Stack>
              </Card>
            </Stack>
          </Grid.Col>
        </Grid>
      </Stack>

      {/* Feature 4 & 5 — Cupping Score + Recipe (completed batches only) */}
      {batch.status === 'completed' && (
        <Grid gutter="lg" mt="xs">
          {/* Submit Cupping Score */}
          <Grid.Col span={{ base: 12, md: 6 }}>
            <Card withBorder>
              <Group gap="xs" mb="md">
                <IconStar size={14} color="var(--mantine-color-muted-gold-6)" />
                <Text size="xs" ff="'Space Mono', monospace" c="dimmed" tt="uppercase" lts="0.06em">
                  Actual Cupping Score
                </Text>
              </Group>
              {batch.actualCuppingScore != null && batch.actualCuppingScore > 0 && !editingScore ? (
                <Group justify="space-between" align="flex-end">
                  <Box>
                    <Text size="2.2rem" fw={800} ff="'Space Mono', monospace" c="muted-gold.6" lh={1}>
                      {batch.actualCuppingScore.toFixed(1)}
                    </Text>
                    <Text fz={10} c="dimmed" mt={4}>SCA score recorded</Text>
                  </Box>
                  <Button
                    size="xs"
                    variant="subtle"
                    color="gray"
                    onClick={() => { setCuppingScore(batch.actualCuppingScore!); setEditingScore(true); }}
                  >
                    Update
                  </Button>
                </Group>
              ) : (
                <Stack gap="sm">
                  <Text size="xs" c="dimmed">
                    Submit the actual SCA cupping score after tasting to improve future predictions.
                  </Text>
                  <Group gap="sm" align="flex-end">
                    <NumberInput
                      size="xs"
                      placeholder="e.g. 86.5"
                      min={60}
                      max={100}
                      step={0.5}
                      decimalScale={1}
                      value={cuppingScore}
                      onChange={setCuppingScore}
                      style={{ flex: 1 }}
                    />
                    <Button
                      size="xs"
                      color="muted-gold"
                      loading={savingScore}
                      disabled={!cuppingScore}
                      onClick={handleSubmitCuppingScore}
                    >
                      Save Score
                    </Button>
                    {editingScore && (
                      <Button
                        size="xs"
                        variant="subtle"
                        color="gray"
                        onClick={() => setEditingScore(false)}
                      >
                        Cancel
                      </Button>
                    )}
                  </Group>
                </Stack>
              )}
            </Card>
          </Grid.Col>

          {/* Save as Recipe */}
          <Grid.Col span={{ base: 12, md: 6 }}>
            <Card withBorder h="100%">
              <Group gap="xs" mb="md">
                <IconBookmark size={14} color="var(--mantine-color-forest-green-6)" />
                <Text size="xs" ff="'Space Mono', monospace" c="dimmed" tt="uppercase" lts="0.06em">
                  Learning & Recipe Builder
                </Text>
              </Group>
              <Stack gap="sm" justify="space-between" h="calc(100% - 36px)">
                <Text size="xs" c="dimmed" lh={1.6}>
                  Save this batch as a recipe template. The system will learn from it and suggest
                  optimal parameters for future batches with the same variety and process.
                </Text>
                <Stack gap={4}>
                  {batch.coffeeVariety && (
                    <Group gap="xs">
                      <Text fz={10} c="dimmed" w={80}>Variety</Text>
                      <Text fz={10} fw={600}>{batch.coffeeVariety}</Text>
                    </Group>
                  )}
                  <Group gap="xs">
                    <Text fz={10} c="dimmed" w={80}>Process</Text>
                    <Badge size="xs" variant="outline" color="gray" tt="capitalize">{batch.processType}</Badge>
                  </Group>
                  {batch.targetFlavorProfile && (
                    <Group gap="xs">
                      <Text fz={10} c="dimmed" w={80}>Flavor</Text>
                      <Text fz={10}>{batch.targetFlavorProfile}</Text>
                    </Group>
                  )}
                </Stack>
                <Button
                  size="xs"
                  variant="outline"
                  color="forest-green"
                  leftSection={<IconBookmark size={12} />}
                  loading={savingRecipe}
                  onClick={handleSaveRecipe}
                  fullWidth
                >
                  Save as Recipe
                </Button>
              </Stack>
            </Card>
          </Grid.Col>
        </Grid>
      )}

      <EditBatchModal
        batch={batch}
        opened={editBatchOpened}
        onClose={() => setEditBatchOpened(false)}
        onSaved={setBatch}
      />

      {/* Stage Advancement Modal */}
      <Modal
        opened={advanceOpened}
        onClose={() => setAdvanceOpened(false)}
        title={
          <Box>
            <Text size="lg" fw={800}>Complete Stage</Text>
            <Text size="xs" c="dimmed" ff="'Space Mono', monospace">
              {STAGE_LABELS[batch.processingStage]} → {nextStage ? STAGE_LABELS[nextStage] : ''}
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
                <Text fz={9} c="dimmed" ff="'Space Mono', monospace" tt="uppercase">Target Weight</Text>
                <Text size="sm" fw={600} ff="'Space Mono', monospace">{expectedAtStage.toFixed(1)} kg</Text>
              </Box>
              {batch.goodLossKg != null && (
                <Box>
                  <Text fz={9} c="dimmed" ff="'Space Mono', monospace" tt="uppercase">Loss So Far</Text>
                  <Text size="sm" fw={600} ff="'Space Mono', monospace" c={batch.badLossKg != null && batch.badLossKg > 0 ? 'red.6' : 'forest-green.6'}>
                    Good: {batch.goodLossKg.toFixed(1)}kg{batch.badLossKg ? ` | Bad: ${batch.badLossKg.toFixed(1)}kg` : ''}
                  </Text>
                </Box>
              )}
            </Group>
          </Card>

          <NumberInput
            label="Current Weight (kg) *"
            placeholder="Weigh the lot and enter result"
            value={advanceWeight}
            onChange={v => setAdvanceWeight(v === '' || v == null ? '' : Number(v))}
            min={0}
            decimalScale={1}
            data-autofocus
          />

          {advanceWeight !== '' && Number(advanceWeight) > 0 && (
            <Card withBorder bg={showLossWarning ? 'red.0' : 'forest-green.0'} padding="sm">
              <Group gap="xs">
                <ThemeIcon size="sm" variant="light" color={showLossWarning ? 'red' : 'forest-green'}>
                  {showLossWarning ? <IconAlertTriangle size={12} /> : <IconCircleCheck size={12} />}
                </ThemeIcon>
                <Box>
                  <Text size="xs" fw={600} c={showLossWarning ? 'red.7' : 'forest-green.7'}>
                    {showLossWarning
                      ? `${advanceLossResult.badLossKg.toFixed(1)} kg bad loss detected`
                      : 'Weight within expected range'}
                  </Text>
                  <Text size="xs" c="dimmed">
                    Good loss: {advanceLossResult.goodLossKg.toFixed(1)} kg
                    {showLossWarning && ` | Bad loss: ${advanceLossResult.badLossKg.toFixed(1)} kg`}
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

          <Group grow>
            <Button variant="outline" onClick={() => setAdvanceOpened(false)}>Cancel</Button>
            <Button
              onClick={handleAdvance}
              loading={advancingStage}
              disabled={advanceWeight === '' || Number(advanceWeight) <= 0}
              bg="forest-green.6"
              rightSection={<IconArrowRight size={16} />}
            >
              Confirm & Advance
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
}
