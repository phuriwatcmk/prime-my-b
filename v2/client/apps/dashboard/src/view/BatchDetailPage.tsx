// ─── Lot Detail — Friendly for non-tech farmers ─────────────────
// Warm, human language: Thai where helpful, no jargon, soft visuals.
// Same data + actions, just reframed.

import {
  Card, Text, Group, Badge, Stack, Box, Center, Grid,
  SimpleGrid, Skeleton, Button,
  Progress, Divider, ActionIcon, Tooltip as MantineTooltip,
  NumberInput, Modal, Textarea, Select, ThemeIcon, Anchor, Image,
} from '@mantine/core';
import {
  IconArrowLeft, IconBolt, IconFlask,
  IconThermometer, IconWeight, IconWind, IconDroplets,
  IconCloudRain, IconArrowRight, IconCircleCheck, IconAlertTriangle,
  IconHistory, IconPencil, IconStar, IconBookmark, IconLeaf, IconSun, IconMoodSmile, IconHeart,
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

// ─── Friendly mappings ────────────────────────────────────────
const STAGE_FRIENDLY: Record<ProcessingStage, { th: string; icon: string }> = {
  cherry_reception: { th: 'รับผลเชอร์รี่', icon: '🍒' },
  depulping: { th: 'ลอกเปลือก', icon: '🔧' },
  fermentation: { th: 'หมัก', icon: '🫙' },
  washing: { th: 'ล้าง', icon: '💧' },
  drying: { th: 'ตากแห้ง', icon: '☀️' },
  stabilization: { th: 'พักบ่ม', icon: '⏳' },
  hulling: { th: 'สีกระลา', icon: '⚙️' },
  storage: { th: 'เก็บรักษา', icon: '📦' },
};

const PROCESS_FRIENDLY: Record<string, { label: string; desc: string }> = {
  washed: { label: 'Washed', desc: 'ล้างสะอาด รสใส' },
  natural: { label: 'Natural', desc: 'ตากทั้งผล รสหวาน' },
  honey: { label: 'Honey', desc: 'เหนียวหวาน กลางๆ' },
  anaerobic: { label: 'Anaerobic', desc: 'หมักไร้อากาศ' },
};

const FRIENDLY_RISK: Record<string, { label: string; emoji: string; color: string; bg: string; desc: string }> = {
  safe: { label: 'สบายใจได้', emoji: '😊', color: '#0f7a4a', bg: '#ecfdf5', desc: 'ทุกอย่างอยู่ในเกณฑ์ดี' },
  caution: { label: 'คอยสังเกต', emoji: '👀', color: '#b45309', bg: '#fffbeb', desc: 'ควรดูใกล้ชิดหน่อย' },
  warning: { label: 'ต้องดูแล', emoji: '⚠️', color: '#c2410c', bg: '#fff7ed', desc: 'ควรแก้ไขเร็วๆ นี้' },
  critical: { label: 'ต้องแก้ทันที', emoji: '🚨', color: '#dc2626', bg: '#fef2f2', desc: 'เสี่ยงเสียหาย ต้องจัดการเลย' },
};

// ─── Friendly stat card ───────────────────────────────────────
function FriendlyStat({
  icon: Icon, label, thai, value, unit, status, hint,
}: {
  icon: React.ElementType; label: string; thai: string; value?: string | null; unit: string;
  status: 'good' | 'warn' | 'bad' | 'neutral';
  hint?: string;
}) {
  const statusMap = {
    good: { dot: '#10b981', pill: 'ปกติ', pillBg: '#ecfdf5', pillColor: '#065f46' },
    warn: { dot: '#f59e0b', pill: 'ควรดู', pillBg: '#fffbeb', pillColor: '#92400e' },
    bad: { dot: '#ef4444', pill: 'ต้องแก้', pillBg: '#fef2f2', pillColor: '#991b1b' },
    neutral: { dot: '#9ca3af', pill: '—', pillBg: '#f9fafb', pillColor: '#6b7280' },
  };
  const s = statusMap[status];
  return (
    <Card withBorder radius="lg" padding="md" style={{ overflow: 'hidden' }}>
      <Group justify="space-between" align="flex-start" mb={8}>
        <Box
          w={36} h={36}
          style={{
            borderRadius: 10,
            background: status === 'good' ? '#ecfdf5' : status === 'warn' ? '#fffbeb' : status === 'bad' ? '#fef2f2' : '#f9fafb',
            border: '1px solid var(--mantine-color-warm-ivory-2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Icon size={16} color={status === 'good' ? '#059669' : status === 'warn' ? '#d97706' : status === 'bad' ? '#dc2626' : '#6b7280'} />
        </Box>
        <Badge size="xs" radius="sm" style={{ background: s.pillBg, color: s.pillColor, border: `1px solid ${s.dot}22`, fontWeight: 700 }}>
          <Group gap={4}>
            <Box w={6} h={6} style={{ borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
            {s.pill}
          </Group>
        </Badge>
      </Group>
      <Text fz={11} fw={700} c="dimmed" ff="'Space Mono', monospace" tt="uppercase" lts="0.04em">{label}</Text>
      <Text fz={10} c="dimmed" mt={1}>{thai}</Text>
      <Text size="xl" fw={800} mt={6} lh={1} style={{ letterSpacing: '-0.02em' }}>
        {value ?? '—'}<Text component="span" size="sm" c="dimmed" fw={500} ml={4}>{unit}</Text>
      </Text>
      {hint && <Text fz={11} c="dimmed" mt={6} lh={1.4}>{hint}</Text>}
    </Card>
  );
}

// ─── Risk helper ──────────────────────────────────────────────
function riskFriendly(level?: string) {
  return FRIENDLY_RISK[level ?? 'safe'] ?? FRIENDLY_RISK.safe;
}

// ─── Custom Chart Tooltip ─────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <Box
      bg="white"
      p="sm"
      style={{
        border: '1px solid var(--mantine-color-warm-ivory-3)',
        borderRadius: 12,
        boxShadow: 'var(--mantine-shadow-sm)',
        fontSize: 12,
      }}
    >
      <Text fz={10} c="dimmed" ff="'Space Mono', monospace" mb={6}>{label}</Text>
      {payload.map((entry: any) => (
        <Group key={entry.dataKey} gap={6} mb={2}>
          <Box w={8} h={8} bg={entry.color} style={{ borderRadius: '50%' }} />
          <Text fz={12} fw={600} ff="'Space Mono', monospace">
            {entry.dataKey === 'pH' ? 'ความเปรี้ยว' : 'อุณหภูมิ'}: {entry.value?.toFixed(entry.dataKey === 'pH' ? 2 : 1) ?? '—'}{entry.dataKey === 'pH' ? '' : '°C'}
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
        <Text c="dimmed">ไม่พบล็อตนี้</Text>
        <Button variant="outline" mt="md" onClick={() => navigate('/')}>
          กลับหน้าหลัก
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
    return raw ? new Date(raw).toLocaleString('th-TH') : '—';
  };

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
    const updated = await effects.fetchLot(id);
    if (updated) setBatch(updated);
    setAdvanceOpened(false);
    setAdvanceWeight('');
    setLossCategory('');
    setLossWeight('');
    setLossNotes('');
    setAdvancingStage(false);
  };

  const advanceLossResult = advanceWeight !== ''
    ? classifyLoss(Number(advanceWeight), expectedAtStage)
    : { goodLossKg: 0, badLossKg: 0 };
  const showLossWarning = advanceLossResult.badLossKg > 0;

  const chartData = [...readings]
    .reverse()
    .map((r: any) => ({
      time: new Date(r.timestamp).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
      pH: r.ph ?? null,
      Temp: r.temperature ?? null,
    }));

  // ── Friendly helpers ────────────────────────────────────────
  const daysSince = Math.max(0, Math.floor((Date.now() - new Date(batch.startedAt).getTime()) / 86400000));
  const friendlyStatus = batch.status === 'active' ? { label: 'กำลังทำ', color: 'green', emoji: '🌱' } : batch.status === 'completed' ? { label: 'เสร็จแล้ว', color: 'gray', emoji: '✅' } : batch.status === 'paused' ? { label: 'พักไว้', color: 'yellow', emoji: '⏸️' } : { label: 'มีปัญหา', color: 'red', emoji: '⚠️' };
  const processInfo = PROCESS_FRIENDLY[batch.processType] ?? { label: batch.processType, desc: '' };
  const weightStatus = (() => {
    if (batch.latestWeight == null || expectedAtStage === 0) return 'neutral' as const;
    const pct = batch.latestWeight / expectedAtStage;
    if (pct >= 0.97) return 'good' as const;
    if (pct >= 0.93) return 'warn' as const;
    return 'bad' as const;
  })();
  const phStatus = batch.latestPh == null ? 'neutral' as const : batch.latestPh < 4.2 ? 'bad' as const : batch.latestPh < 4.6 ? 'warn' as const : 'good' as const;
  const tempStatus = batch.latestTemp == null ? 'neutral' as const : batch.latestTemp > 30 ? 'bad' as const : batch.latestTemp > 28 ? 'warn' as const : 'good' as const;
  const humidityStatus = batch.humidityPercent == null ? 'neutral' as const : batch.humidityPercent > 65 ? 'bad' as const : batch.humidityPercent > 60 ? 'warn' as const : 'good' as const;
  const totalLoss = (batch.goodLossKg ?? 0) + (batch.badLossKg ?? 0);
  const yieldPct = batch.initialWeightKg && batch.initialWeightKg > 0 ? ((batch.initialWeightKg - totalLoss) / batch.initialWeightKg * 100) : null;

  return (
    <Box p={{ base: 'md', md: 'xl' }} maw={1120} mx="auto">
      <Stack gap="lg">
        {/* ── Hero — coffee-forward, warm ──────────────────────── */}
        <Card radius="xl" padding={0} style={{ overflow: 'hidden', border: 'none' }}>
          <Box
            style={{
              background: 'linear-gradient(135deg, #1e3d2f 0%, #2d5a44 55%, #3a6b4f 100%)',
              position: 'relative', overflow: 'hidden',
            }}
          >
            <Box
              style={{
                position: 'absolute', inset: 0,
                background: 'radial-gradient(700px 320px at 92% -5%, rgba(203,166,90,0.22), transparent 60%), radial-gradient(500px 300px at 0% 100%, rgba(255,255,255,0.07), transparent 60%)',
                pointerEvents: 'none',
              }}
            />
            {/* Subtle coffee bean watermark */}
            <Box
              style={{
                position: 'absolute', right: -20, bottom: -30, opacity: 0.06, fontSize: 120, lineHeight: 1, pointerEvents: 'none', transform: 'rotate(-12deg)',
              }}
            >
              ☕
            </Box>
            <Grid gutter={0} style={{ position: 'relative', minHeight: 280 }}>
              <Grid.Col span={{ base: 12, md: 7 }}>
                <Box p="md" h={280} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <Group gap="sm" mb={8}>
                    <ActionIcon variant="subtle" color="white" size="sm" onClick={() => navigate('/')} style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.15)' }}>
                      <IconArrowLeft size={14} color="white" />
                    </ActionIcon>
                    <Badge size="xs" variant="white" color="forest-green" ff="'Space Mono', monospace" style={{ fontWeight: 700 }}>
                      Lot Detail
                    </Badge>
                    <Badge size="xs" variant="outline" style={{ background: 'rgba(203,166,90,0.18)', color: '#fde68a', borderColor: 'rgba(253,230,138,0.35)', fontWeight: 600 }}>
                      ☕ กาแฟ
                    </Badge>
                    <Text fz={10} c="white" style={{ opacity: 0.65 }} ff="'Space Mono', monospace">
                      {batch.coffeeVariety || '—'} · {daysSince} วันที่แล้ว
                    </Text>
                  </Group>
                  <Group gap="xs" align="center" mb={4}>
                    <Text size="lg" fw={800} c="white" lh={1.1} style={{ letterSpacing: '-0.02em' }} truncate>
                      {batch.name}
                    </Text>
                    <MantineTooltip label="แก้ไขชื่อ/โน้ต">
                      <ActionIcon variant="subtle" size="sm" onClick={() => setEditBatchOpened(true)} style={{ background: 'rgba(255,255,255,0.10)' }}>
                        <IconPencil size={14} color="white" />
                      </ActionIcon>
                    </MantineTooltip>
                  </Group>
                  <Group gap={6} wrap="wrap" mb={8}>
                    <Badge size="sm" variant="white" color="forest-green" leftSection={<span style={{ fontSize: 11 }}>{friendlyStatus.emoji}</span>} style={{ fontWeight: 700 }}>
                      {friendlyStatus.label}
                    </Badge>
                    <Badge size="sm" variant="outline" style={{ background: 'rgba(255,255,255,0.12)', color: 'white', borderColor: 'rgba(255,255,255,0.22)', fontWeight: 600 }}>
                      {processInfo.label} · {processInfo.desc}
                    </Badge>
                    {batch.coffeeVariety && (
                      <Badge size="sm" variant="outline" style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.9)', borderColor: 'rgba(255,255,255,0.18)' }}>
                        {batch.coffeeVariety}
                      </Badge>
                    )}
                  </Group>
                  <Text size="xs" c="white" style={{ opacity: 0.78 }} lineClamp={2} maw={520} mb={12}>
                    {batch.notes ? batch.notes : 'ล็อตนี้คือเรื่องราวของเมล็ด — จากเชอร์รี่บนดอยสู่ถังหมักและลานตาก'}
                  </Text>
                  <Group gap={6} wrap="nowrap">
                    <Button
                      size="xs"
                      variant="white"
                      color="forest-green"
                      leftSection={<IconBolt size={14} />}
                      loading={analyzing}
                      onClick={handleAnalyze}
                      styles={{ root: { fontWeight: 700 } }}
                    >
                      วิเคราะห์ใหม่
                    </Button>
                    {canAdvance && (
                      <Button
                        size="xs"
                        variant="outline"
                        style={{ background: 'rgba(255,255,255,0.14)', color: 'white', borderColor: 'rgba(255,255,255,0.28)', fontWeight: 700 }}
                        rightSection={<IconArrowRight size={14} color="white" />}
                        onClick={() => {
                          setAdvanceWeight(batch.latestWeight ?? '');
                          setAdvanceOpened(true);
                        }}
                      >
                        เสร็จขั้นนี้
                      </Button>
                    )}
                    {batch.status === 'active' && !canAdvance && (
                      <Button size="xs" variant="white" color="forest-green" onClick={handleComplete} styles={{ root: { fontWeight: 700 } }}>
                        ปิดล็อต
                      </Button>
                    )}
                  </Group>
                  <Group gap={6} mt={10} c="white" style={{ opacity: 0.65 }}>
                    <IconLeaf size={12} color="white" />
                    <Text fz={10} c="white" ff="'Space Mono', monospace">
                      เริ่ม {new Date(batch.startedAt).toLocaleDateString('th-TH')} · {enabledStages.length} ขั้นตอน
                    </Text>
                  </Group>
                </Box>
              </Grid.Col>
              <Grid.Col span={{ base: 12, md: 5 }}>
                <Box
                  h={280}
                  style={{
                    position: 'relative',
                    height: 280,
                    background: '#0f2e1f',
                    overflow: 'hidden',
                    borderLeft: '1px solid rgba(255,255,255,0.10)',
                  }}
                  visibleFrom="md"
                >
                  <Image
                    src={
                      batch.processingStage === 'cherry_reception'
                        ? '/premium_photo-1670758010444-f0ead2419cc8.avif'
                        : batch.processingStage === 'fermentation' || batch.processType === 'anaerobic'
                        ? '/coffee-ferment-batch.avif'
                        : batch.processingStage === 'drying'
                        ? '/Drying%20Yard.avif'
                        : batch.processingStage === 'depulping' || batch.processingStage === 'washing'
                        ? '/cherry-coffee.avif'
                        : '/premium_photo-1670758010444-f0ead2419cc8.avif'
                    }
                    alt="Coffee processing"
                    h={280}
                    fit="cover"
                    style={{ height: 280 }}
                    fallbackSrc="/cherry-coffee.avif"
                  />
                  <Box
                    style={{
                      position: 'absolute', inset: 0,
                      background: 'linear-gradient(90deg, #1e3d2f 0%, rgba(30,61,47,0.55) 18%, rgba(30,61,47,0) 55%), linear-gradient(0deg, rgba(0,0,0,0.35) 0%, transparent 45%)',
                      pointerEvents: 'none',
                    }}
                  />
                  <Box style={{ position: 'absolute', left: 14, bottom: 12, right: 14 }}>
                    <Badge size="xs" variant="white" color="forest-green" style={{ fontWeight: 700, boxShadow: '0 2px 8px rgba(0,0,0,0.25)' }}>
                      {STAGE_FRIENDLY[batch.processingStage]?.icon} {STAGE_FRIENDLY[batch.processingStage]?.th}
                    </Badge>
                    <Text size="xs" fw={700} c="white" mt={6} style={{ textShadow: '0 1px 8px rgba(0,0,0,0.55)' }}>
                      {batch.processType === 'washed' ? 'ถังหมัก · ล้างสะอาด' : batch.processType === 'natural' ? 'ลานตาก · แดดธรรมชาติ' : batch.processType === 'honey' ? 'ตากแบบฮันนี่' : 'ถังหมักไร้อากาศ'}
                    </Text>
                    <Text fz={10} c="white" style={{ opacity: 0.85, textShadow: '0 1px 6px rgba(0,0,0,0.45)' }}>
                      รูปประกอบเพื่อให้เห็นภาพ — ไม่ใช่รูปจริงของล็อตนี้
                    </Text>
                  </Box>
                  <Box
                    px={8} py={4}
                    style={{
                      position: 'absolute', top: 10, right: 10,
                      borderRadius: 999,
                      background: 'rgba(0,0,0,0.45)',
                      backdropFilter: 'blur(6px)',
                      border: '1px solid rgba(255,255,255,0.18)',
                      display: 'flex', alignItems: 'center', gap: 6,
                    }}
                  >
                    <Box w={6} h={6} style={{ borderRadius: '50%', background: '#4ade80', boxShadow: '0 0 0 4px rgba(74,222,128,0.25)' }} />
                    <Text fz={10} c="white" fw={700} ff="'Space Mono', monospace">COFFEE LOT</Text>
                  </Box>
                </Box>
                {/* Mobile: thin coffee strip */}
                <Box hiddenFrom="md" h={110} style={{ position: 'relative', overflow: 'hidden' }}>
                  <Image
                    src="/cherry-coffee.avif"
                    alt="Coffee"
                    h={110}
                    fit="cover"
                  />
                  <Box style={{ position: 'absolute', inset: 0, background: 'linear-gradient(0deg, rgba(30,61,47,0.55) 0%, transparent 60%)' }} />
                </Box>
              </Grid.Col>
            </Grid>
          </Box>
          {/* ── Process photo strip — makes it obviously coffee ── */}
          <Box px={{ base: 'md', md: 'lg' }} py="sm" style={{ background: '#fff', borderTop: '1px solid var(--mantine-color-warm-ivory-2)', borderBottom: '1px solid var(--mantine-color-warm-ivory-2)' }}>
            <SimpleGrid cols={3} spacing="xs">
              {[
                {
                  label: 'ต้นกาแฟ',
                  th: 'Coffee Tree',
                  src: '/premium_photo-1670758010444-f0ead2419cc8.avif',
                  fallback: '/photo-1670758566316-13ea9d10580d.avif',
                },
                {
                  label: 'ผลกาแฟ',
                  th: 'Coffee Cherry',
                  src: '/cherry-coffee.avif',
                  fallback: '/coffee-query.avif',
                },
                {
                  label: 'ลานตาก',
                  th: 'Drying Yard',
                  src: '/Drying%20Yard.avif',
                  fallback: '/coffee-ferment-batch.avif',
                },
              ].map(item => (
                <Box key={item.label} style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--mantine-color-warm-ivory-2)', background: 'var(--mantine-color-warm-ivory-0)' }}>
                  <Box h={72} style={{ overflow: 'hidden', background: '#0f2e1f' }}>
                    <Image src={item.src} fallbackSrc={item.fallback} alt={item.label} h={72} fit="cover" />
                  </Box>
                  <Box px={8} py={6} ta="center">
                    <Text fz={11} fw={700} lh={1}>{item.label}</Text>
                    <Text fz={9} c="dimmed" ff="'Space Mono', monospace">{item.th}</Text>
                  </Box>
                </Box>
              ))}
            </SimpleGrid>
            <Text fz={9} c="dimmed" ta="center" mt={6} ff="'Space Mono', monospace" opacity={0.6}>
              ภาพประกอบกาแฟ — ต้นกาแฟ · ผลกาแฟ (เชอร์รี่) · ลานตาก
            </Text>
          </Box>

          {/* Quick yield bar */}
          {batch.initialWeightKg != null && batch.initialWeightKg > 0 && (
            <Box px={{ base: 'md', md: 'lg' }} py="sm" bg="warm-ivory.0" style={{ borderTop: '1px solid var(--mantine-color-warm-ivory-2)' }}>
              <Group justify="space-between" mb={6}>
                <Group gap={6}>
                  <IconWeight size={14} color="var(--mantine-color-dimmed)" />
                  <Text fz={11} fw={700} c="dimmed" ff="'Space Mono', monospace" tt="uppercase" lts="0.04em">น้ำหนักรวม</Text>
                  <Text fz={11} c="dimmed">— เทียบกับที่คาด</Text>
                </Group>
                <Group gap={6}>
                  <Text fz={12} fw={700} ff="'Space Mono', monospace">{batch.latestWeight?.toFixed(1) ?? '—'} / {expectedAtStage.toFixed(1)} กก.</Text>
                  {weightStatus === 'good' && <Badge size="xs" color="green" variant="light">อยู่ในเกณฑ์</Badge>}
                  {weightStatus === 'warn' && <Badge size="xs" color="yellow" variant="light" c="dark">ควรดู</Badge>}
                  {weightStatus === 'bad' && <Badge size="xs" color="red" variant="filled">ผิดปกติ</Badge>}
                </Group>
              </Group>
              <Progress
                value={Math.min(100, ((batch.latestWeight ?? 0) / (expectedAtStage || 1)) * 100)}
                size="md"
                radius="xl"
                color={weightStatus === 'good' ? 'forest-green' : weightStatus === 'warn' ? 'yellow' : weightStatus === 'bad' ? 'red' : 'gray'}
                style={{ background: 'var(--mantine-color-warm-ivory-2)' }}
              />
              <Group justify="space-between" mt={6}>
                <Text fz={10} c="dimmed" ff="'Space Mono', monospace">
                  {yieldPct != null ? `ได้ผล ~${yieldPct.toFixed(0)}%` : 'รอชั่งน้ำหนัก'} {totalLoss > 0 ? `· สูญเสีย ${totalLoss.toFixed(1)} กก.` : '· ยังไม่พบการสูญเสีย'}
                </Text>
                <Text fz={10} c="dimmed" ff="'Space Mono', monospace">เป้า {expectedAtStage.toFixed(1)} กก.</Text>
              </Group>
            </Box>
          )}
        </Card>

        {/* ── Stepper — friendly timeline ──────────────────────── */}
        <Card withBorder radius="lg" padding="sm" bg="white" data-demo-stepper>
          <Group justify="space-between" mb={8} px={4}>
            <Group gap={6}>
              <Box w={24} h={24} bg="forest-green.0" style={{ borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--mantine-color-forest-green-2)' }}>
                <IconSun size={12} color="var(--mantine-color-forest-green-6)" />
              </Box>
              <Text size="xs" fw={700}>เส้นทางการผลิต</Text>
              <Text fz={10} c="dimmed" ff="'Space Mono', monospace">ขั้น {currentStageIdx + 1} / {enabledStages.length}</Text>
            </Group>
            <Badge size="xs" variant="light" color="forest-green" ff="'Space Mono', monospace">
              {STAGE_FRIENDLY[batch.processingStage]?.th ?? STAGE_LABELS[batch.processingStage]}
            </Badge>
          </Group>
          <Box style={{ overflowX: 'auto', paddingBottom: 4 }}>
            <Group gap={0} wrap="nowrap" px={4} style={{ minWidth: 'max-content' }}>
              {enabledStages.map((stage, idx) => {
                const isCompleted = idx < currentStageIdx;
                const isCurrent = idx === currentStageIdx;
                const friendly = STAGE_FRIENDLY[stage];
                return (
                  <Group key={stage} gap={0} wrap="nowrap">
                    <Stack gap={4} align="center" style={{ minWidth: 84 }}>
                      <Box
                        w={28} h={28}
                        style={{
                          borderRadius: '50%',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: isCompleted ? 'var(--mantine-color-forest-green-6)' : isCurrent ? '#fff' : 'var(--mantine-color-warm-ivory-1)',
                          border: isCurrent ? '2px solid var(--mantine-color-forest-green-6)' : isCompleted ? 'none' : '1px solid var(--mantine-color-warm-ivory-3)',
                          boxShadow: isCurrent ? '0 0 0 6px rgba(30,61,47,0.10)' : undefined,
                          flexShrink: 0,
                        }}
                      >
                        {isCompleted ? <IconCircleCheck size={14} color="white" /> : <Text fz={12}>{friendly.icon}</Text>}
                      </Box>
                      <Text fz={10} fw={isCurrent ? 700 : 500} c={isCurrent ? 'forest-green.7' : isCompleted ? 'forest-green.6' : 'dimmed'} ta="center" lh={1.1}>
                        {friendly.th}
                      </Text>
                      <Text fz={9} c="dimmed" ff="'Space Mono', monospace" ta="center">{STAGE_LABELS[stage].split(' ')[0]}</Text>
                    </Stack>
                    {idx < enabledStages.length - 1 && (
                      <Box w={32} h={2} mx={2} mt={-18} style={{ background: isCompleted ? 'var(--mantine-color-forest-green-4)' : 'var(--mantine-color-warm-ivory-3)', borderRadius: 2, flexShrink: 0 }} />
                    )}
                  </Group>
                );
              })}
            </Group>
          </Box>
        </Card>

        {/* ── Friendly sensor grid ─────────────────────────────── */}
        <SimpleGrid cols={{ base: 2, md: 4 }} spacing="sm">
          <FriendlyStat
            icon={IconWeight}
            label="Weight"
            thai="น้ำหนักล็อต"
            value={batch.latestWeight?.toFixed(1)}
            unit="กก."
            status={weightStatus}
            hint={weightStatus === 'good' ? 'อยู่ในเกณฑ์ที่คาดไว้' : weightStatus === 'warn' ? 'ลดลงเยอะกว่าปกติเล็กน้อย' : weightStatus === 'bad' ? 'ลดลงผิดปกติ ควรตรวจสอบ' : 'รอข้อมูลชั่งน้ำหนัก'}
          />
          {(batch.processingStage === 'fermentation' || batch.processType === 'washed' || batch.processType === 'anaerobic') && (
            <FriendlyStat
              icon={IconFlask}
              label="Acidity · pH"
              thai="ความเปรี้ยว"
              value={batch.latestPh?.toFixed(2)}
              unit=""
              status={phStatus}
              hint={phStatus === 'good' ? 'เปรี้ยวพอดี หมักไปได้สวย' : phStatus === 'warn' ? 'เริ่มเปรี้ยวจัด' : phStatus === 'bad' ? 'เปรี้ยวเกิน อาจขม' : 'รอการวัดรอบถัดไป'}
            />
          )}
          {(['fermentation', 'drying', 'storage', 'cherry_reception'] as ProcessingStage[]).includes(batch.processingStage) && (
            <FriendlyStat
              icon={IconThermometer}
              label="Temperature"
              thai="อุณหภูมิ"
              value={batch.latestTemp?.toFixed(1)}
              unit="°C"
              status={tempStatus}
              hint={tempStatus === 'good' ? 'เย็นสบาย กำลังดี' : tempStatus === 'warn' ? 'เริ่มอุ่น' : tempStatus === 'bad' ? 'ร้อนไป เสี่ยงเสีย' : 'รอเซนเซอร์'}
            />
          )}
          {(['drying', 'storage', 'stabilization'] as ProcessingStage[]).includes(batch.processingStage) && (
            <FriendlyStat
              icon={IconDroplets}
              label="Humidity"
              thai="ความชื้น"
              value={batch.humidityPercent?.toFixed(0)}
              unit="%"
              status={humidityStatus}
              hint={humidityStatus === 'good' ? 'แห้งพอดี' : humidityStatus === 'warn' ? 'ชื้นกว่าปกติ' : humidityStatus === 'bad' ? 'ชื้นมาก เสี่ยงรา' : 'รอการวัด'}
            />
          )}
          {batch.processingStage === 'drying' && (
            <FriendlyStat
              icon={IconCloudRain}
              label="Rain"
              thai="ฝน"
              value={batch.rainDetected ? 'มีฝน' : 'ไม่มีฝน'}
              unit=""
              status={batch.rainDetected ? 'bad' : 'good'}
              hint={batch.rainDetected ? 'โดนฝน ต้องคลุมด่วน' : 'อากาศแห้งดี'}
            />
          )}
          {batch.processType === 'anaerobic' && (
            <FriendlyStat
              icon={IconWind}
              label="CO₂"
              thai="ก๊าซคาร์บอน"
              value={batch.latestCo2?.toFixed(1)}
              unit="%"
              status={batch.latestCo2 != null && batch.latestCo2 > 70 ? 'bad' : batch.latestCo2 != null && batch.latestCo2 > 50 ? 'warn' : 'good'}
              hint={batch.latestCo2 != null && batch.latestCo2 > 70 ? 'สูงมาก ต้องระบาย' : 'ปกติ'}
            />
          )}
        </SimpleGrid>

        <Grid gutter="lg">
          <Grid.Col span={{ base: 12, lg: 8 }}>
            <Stack gap="lg">
              <Card withBorder radius="lg" padding="md">
                <Group justify="space-between" mb="xs">
                  <Group gap={6}>
                    <Box w={24} h={24} bg="forest-green.0" style={{ borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <IconFlask size={12} color="var(--mantine-color-forest-green-6)" />
                    </Box>
                    <Box>
                      <Text size="xs" fw={700}>กราฟความเปลี่ยนแปลง</Text>
                      <Text fz={10} c="dimmed">ดูแนวโน้มความเปรี้ยวและอุณหภูมิ</Text>
                    </Box>
                  </Group>
                  <Group gap={6}>
                    <Group gap={4}><Box w={12} h={3} bg="forest-green.6" style={{ borderRadius: 2 }} /><Text fz={10} c="dimmed">เปรี้ยว</Text></Group>
                    <Group gap={4}><Box w={12} h={3} bg="orange.5" style={{ borderRadius: 2 }} /><Text fz={10} c="dimmed">อุณหภูมิ</Text></Group>
                  </Group>
                </Group>
                {readings.length === 0 ? (
                  <Box h={220} bg="warm-ivory.0" style={{ borderRadius: 12, border: '1px dashed var(--mantine-color-warm-ivory-3)' }}>
                    <Center h="100%">
                      <Stack align="center" gap={6}>
                        <IconMoodSmile size={28} color="var(--mantine-color-warm-ivory-5)" />
                        <Text size="sm" c="dimmed">ยังไม่มีข้อมูลเซนเซอร์</Text>
                        <Text fz={11} c="dimmed">เริ่มวัดครั้งแรก ระบบจะวาดกราฟให้อัตโนมัติ</Text>
                      </Stack>
                    </Center>
                  </Box>
                ) : (
                  <Box mt={4}>
                    <ResponsiveContainer width="100%" height={240}>
                      <LineChart data={chartData} margin={{ top: 8, right: 16, left: -8, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--mantine-color-warm-ivory-3)" vertical={false} />
                        <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--mantine-color-dimmed)' }} tickLine={false} axisLine={{ stroke: 'var(--mantine-color-warm-ivory-3)' }} interval="preserveStartEnd" />
                        <YAxis yAxisId="ph" tick={{ fontSize: 10, fill: 'var(--mantine-color-forest-green-6)' }} tickLine={false} axisLine={false} domain={['dataMin - 0.3', 'dataMax + 0.3']} tickFormatter={(v: number) => v.toFixed(1)} />
                        <YAxis yAxisId="temp" orientation="right" tick={{ fontSize: 10, fill: 'var(--mantine-color-orange-5)' }} tickLine={false} axisLine={false} domain={['dataMin - 2', 'dataMax + 2']} tickFormatter={(v: number) => v.toFixed(0)} />
                        <Tooltip content={<ChartTooltip />} />
                        <Line yAxisId="ph" type="monotone" dataKey="pH" stroke="var(--mantine-color-forest-green-6)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--mantine-color-forest-green-6)', strokeWidth: 0 }} activeDot={{ r: 5, fill: 'var(--mantine-color-forest-green-6)', stroke: 'white', strokeWidth: 2 }} />
                        <Line yAxisId="temp" type="monotone" dataKey="Temp" stroke="var(--mantine-color-orange-5)" strokeWidth={2.5} strokeDasharray="6 3" dot={{ r: 3, fill: 'var(--mantine-color-orange-5)', strokeWidth: 0 }} activeDot={{ r: 5, fill: 'var(--mantine-color-orange-5)', stroke: 'white', strokeWidth: 2 }} />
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
                      บันทึกค่าใหม่ที่{' '}
                      <Anchor component={Link} to={`/demo/${id}`} size="xs">
                        หน้าเซนเซอร์
                      </Anchor>
                    </Text>
                  }
                />
              )}
            </Stack>
          </Grid.Col>

          <Grid.Col span={{ base: 12, lg: 4 }}>
            <Stack gap="lg">
              {/* ── AI helper — friendly ─────────────────────── */}
              <Card
                withBorder
                radius="lg"
                padding="md"
                style={{
                  background: latestAnalysis ? riskFriendly(latestAnalysis.riskLevel).bg : '#fff',
                  borderColor: latestAnalysis ? `${riskFriendly(latestAnalysis.riskLevel).color}22` : undefined,
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                <Group justify="space-between" mb="md">
                  <Group gap={6}>
                    <Box w={28} h={28} style={{ borderRadius: 8, background: '#fff', border: '1px solid var(--mantine-color-warm-ivory-3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <IconBolt size={14} color={latestAnalysis ? riskFriendly(latestAnalysis.riskLevel).color : 'var(--mantine-color-forest-green-6)'} />
                    </Box>
                    <Box>
                      <Text size="xs" fw={700}>ผู้ช่วยแนะนำ</Text>
                      <Text fz={10} c="dimmed">สรุปให้เข้าใจง่าย</Text>
                    </Box>
                  </Group>
                  <Group gap={6}>
                    {pastAnalysisHistory.length > 0 && (
                      <Button size="compact-xs" variant={showAnalysisHistory ? 'light' : 'subtle'} color="gray" leftSection={<IconHistory size={12} />} onClick={() => setShowAnalysisHistory(v => !v)}>
                        ประวัติ ({pastAnalysisHistory.length})
                      </Button>
                    )}
                    {latestAnalysis && (
                      <Badge size="sm" radius="sm" style={{ background: riskFriendly(latestAnalysis.riskLevel).color, color: 'white', fontWeight: 700 }}>
                        {riskFriendly(latestAnalysis.riskLevel).emoji} {riskFriendly(latestAnalysis.riskLevel).label}
                      </Badge>
                    )}
                  </Group>
                </Group>

                {!latestAnalysis ? (
                  <Center py="md">
                    <Stack align="center" gap={8}>
                      <Box w={44} h={44} style={{ borderRadius: 12, background: 'var(--mantine-color-warm-ivory-1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <IconHeart size={20} color="var(--mantine-color-muted-gold-6)" />
                      </Box>
                      <Text size="sm" fw={600}>ยังไม่มีคำแนะนำ</Text>
                      <Text size="xs" c="dimmed" ta="center" maw={260}>
                        กด “วิเคราะห์ใหม่” ระบบจะสรุปให้ว่าควรทำอะไรต่อด้วยภาษาง่ายๆ
                      </Text>
                      <Group gap={6} mt={4}>
                        <Button size="xs" variant="filled" color="forest-green" leftSection={<IconBolt size={12} />} onClick={handleAnalyze} loading={analyzing}>
                          วิเคราะห์เลย
                        </Button>
                        <Button component={Link} to={`/zones/${id}/analysis`} size="xs" variant="subtle" color="gray">
                          ดูหน้าเต็ม
                        </Button>
                      </Group>
                    </Stack>
                  </Center>
                ) : (
                  <Stack gap="md">
                    {analysisFromArchive && (
                      <Badge size="xs" variant="light" color="gray" ff="'Space Mono', monospace">รายงานล่าสุดจากคลัง</Badge>
                    )}
                    <Box
                      p="sm"
                      style={{
                        borderRadius: 12,
                        background: '#fff',
                        border: `1px solid ${riskFriendly(latestAnalysis.riskLevel).color}18`,
                      }}
                    >
                      <Group gap={6} mb={4}>
                        <Text fz={16}>{riskFriendly(latestAnalysis.riskLevel).emoji}</Text>
                        <Text size="sm" fw={800} c={riskFriendly(latestAnalysis.riskLevel).color}>
                          {riskFriendly(latestAnalysis.riskLevel).label}
                        </Text>
                        <Text fz={11} c="dimmed">· {riskFriendly(latestAnalysis.riskLevel).desc}</Text>
                      </Group>
                      <Text fz={11} c="dimmed" ff="'Space Mono', monospace">
                        ขั้น {latestAnalysis.stageNumber}/{latestAnalysis.totalStages} · {latestAnalysis.stage}
                      </Text>
                      <Progress value={(latestAnalysis.stageNumber / latestAnalysis.totalStages) * 100} color={riskFriendly(latestAnalysis.riskLevel).color} size="sm" radius="xl" mt={8} />
                    </Box>

                    {latestAnalysis.predictedScore != null && (
                      <Card withBorder radius="md" padding="sm" bg="white">
                        <Group justify="space-between">
                          <Box>
                            <Text fz={10} fw={700} ff="'Space Mono', monospace" tt="uppercase" c="dimmed">คะแนนที่คาด</Text>
                            <Text fz={11} c="dimmed">ยิ่งสูงยิ่งดี</Text>
                          </Box>
                          <Group gap={4} align="flex-end">
                            <Text size="xl" fw={800} c="muted-gold.6" lh={1}>{latestAnalysis.predictedScore.toFixed(1)}</Text>
                            <Text fz={11} c="dimmed" mb={2}>/ 100</Text>
                          </Group>
                        </Group>
                      </Card>
                    )}

                    <Box p="sm" style={{ borderRadius: 12, background: '#fff', border: '1px solid var(--mantine-color-warm-ivory-2)' }}>
                      <Group gap={6} mb={6}>
                        <IconMoodSmile size={14} color={riskFriendly(latestAnalysis.riskLevel).color} />
                        <Text size="xs" fw={700}>ควรทำอะไรต่อ</Text>
                      </Group>
                      <Text size="sm" lh={1.6} style={{ whiteSpace: 'pre-wrap' }}>
                        {latestAnalysis.recommendation}
                      </Text>
                    </Box>

                    {latestAnalysis.estimatedHoursRemaining != null && (
                      <Group justify="space-between" bg="white" p="sm" style={{ borderRadius: 10, border: '1px solid var(--mantine-color-warm-ivory-2)' }}>
                        <Text size="xs" c="dimmed">เวลาที่เหลือโดยประมาณ</Text>
                        <Text size="sm" fw={700} ff="'Space Mono', monospace">~{latestAnalysis.estimatedHoursRemaining.toFixed(1)} ชม.</Text>
                      </Group>
                    )}

                    <Text fz={10} c="dimmed" ff="'Space Mono', monospace" ta="center" opacity={0.7}>
                      อัปเดต {formatAnalysisDate(latestAnalysis)}
                    </Text>

                    <Button size="xs" variant="outline" leftSection={<IconBolt size={14} />} loading={analyzing} onClick={handleAnalyze} fullWidth>
                      วิเคราะห์ใหม่
                    </Button>
                  </Stack>
                )}

                {showAnalysisHistory && pastAnalysisHistory.length > 0 && (
                  <>
                    <Divider my="md" />
                    <Text size="xs" ff="'Space Mono', monospace" c="dimmed" tt="uppercase" lts="0.06em" mb="sm">
                      รายงานก่อนหน้า
                    </Text>
                    <Stack gap="sm">
                      {pastAnalysisHistory.map(entry => (
                        <Box key={entry.id} p="sm" bg="white" style={{ borderRadius: 10, border: '1px solid var(--mantine-color-warm-ivory-2)' }}>
                          <Group justify="space-between" mb={4}>
                            <Text size="xs" fw={600}>{entry.stage}</Text>
                            <Badge size="xs" style={{ background: riskFriendly(entry.riskLevel).color, color: 'white' }}>
                              {riskFriendly(entry.riskLevel).label}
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

              {/* ── Alerts — friendly ────────────────────────── */}
              <Card withBorder radius="lg" padding="md">
                <Group justify="space-between" mb="md">
                  <Group gap={6}>
                    <Box w={24} h={24} style={{ borderRadius: 7, background: unackBatchAlerts.length ? '#fef2f2' : 'var(--mantine-color-warm-ivory-1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <IconAlertTriangle size={12} color={unackBatchAlerts.length ? '#dc2626' : 'var(--mantine-color-dimmed)'} />
                    </Box>
                    <Text size="xs" fw={700}>การแจ้งเตือน</Text>
                    <AlertGuidelineButton size={13} />
                  </Group>
                  {unackBatchAlerts.length > 0 ? (
                    <Badge size="xs" color="red" variant="filled" style={{ fontWeight: 700 }}>{unackBatchAlerts.length} ใหม่</Badge>
                  ) : (
                    <Badge size="xs" variant="light" color="green">ปกติ</Badge>
                  )}
                </Group>
                {batchAlertHistory.length === 0 ? (
                  <Box py="md" style={{ borderRadius: 12, background: 'var(--mantine-color-warm-ivory-0)', border: '1px dashed var(--mantine-color-warm-ivory-3)' }}>
                    <Center>
                      <Stack align="center" gap={4}>
                        <IconMoodSmile size={22} color="var(--mantine-color-forest-green-5)" />
                        <Text size="xs" fw={600} c="forest-green.7">ยังไม่มีอะไรต้องห่วง</Text>
                        <Text fz={11} c="dimmed">ระบบจะแจ้งเตือนทันทีถ้าพบความผิดปกติ</Text>
                      </Stack>
                    </Center>
                  </Box>
                ) : (
                  <Stack gap="xs">
                    {batchAlertHistory.map(alert => (
                      <AlertDetailCard key={alert.id} alert={alert} showAck onAck={() => effects.resolveAlert(alert.id)} />
                    ))}
                  </Stack>
                )}
              </Card>

              {/* ── Friendly details ─────────────────────────── */}
              <Card withBorder radius="lg" padding="md">
                <Group justify="space-between" mb="sm">
                  <Text size="xs" fw={700}>เกี่ยวกับล็อตนี้</Text>
                  <ActionIcon variant="subtle" color="gray" size="sm" onClick={() => setEditBatchOpened(true)}>
                    <IconPencil size={14} />
                  </ActionIcon>
                </Group>
                <Stack gap="sm">
                  {batch.targetFlavorProfile && (
                    <Group gap={8} wrap="nowrap">
                      <Box w={28} h={28} style={{ borderRadius: 8, background: 'var(--mantine-color-warm-ivory-1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <IconStar size={14} color="var(--mantine-color-muted-gold-6)" />
                      </Box>
                      <Box>
                        <Text fz={10} c="dimmed" ff="'Space Mono', monospace" tt="uppercase">รสที่อยากได้</Text>
                        <Text size="sm" fw={500}>{batch.targetFlavorProfile}</Text>
                      </Box>
                    </Group>
                  )}
                  {batch.ambientTemp != null && (
                    <Group gap={8}>
                      <Box w={28} h={28} style={{ borderRadius: 8, background: 'var(--mantine-color-warm-ivory-1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <IconSun size={14} color="var(--mantine-color-orange-5)" />
                      </Box>
                      <Box>
                        <Text fz={10} c="dimmed" ff="'Space Mono', monospace" tt="uppercase">อุณหภูมิโรงเรือน</Text>
                        <Text size="sm" fw={600}>{batch.ambientTemp}°C</Text>
                      </Box>
                    </Group>
                  )}
                  <Box p="sm" style={{ borderRadius: 10, background: 'var(--mantine-color-warm-ivory-0)', border: '1px solid var(--mantine-color-warm-ivory-2)' }}>
                    <Text fz={10} c="dimmed" ff="'Space Mono', monospace" tt="uppercase" mb={4}>โน้ต</Text>
                    <Text size="sm" lh={1.6} c={batch.notes ? undefined : 'dimmed'}>
                      {batch.notes || 'ยังไม่มีโน้ต — เพิ่มเรื่องราว เช่น แหล่งเมล็ด วิธีดูแล'}
                    </Text>
                  </Box>
                </Stack>
              </Card>
            </Stack>
          </Grid.Col>
        </Grid>
      </Stack>

      {batch.status === 'completed' && (
        <Grid gutter="lg" mt="xs">
          <Grid.Col span={{ base: 12, md: 6 }}>
            <Card withBorder radius="lg" padding="md">
              <Group gap={6} mb="sm">
                <IconStar size={14} color="var(--mantine-color-muted-gold-6)" />
                <Text size="xs" fw={700}>ให้คะแนนจริงหลังชิม</Text>
                <Text fz={10} c="dimmed">ช่วยระบบเรียนรู้</Text>
              </Group>
              {batch.actualCuppingScore != null && batch.actualCuppingScore > 0 && !editingScore ? (
                <Group justify="space-between" align="flex-end">
                  <Box>
                    <Text size="2rem" fw={800} c="muted-gold.6" lh={1}>
                      {batch.actualCuppingScore.toFixed(1)}
                    </Text>
                    <Text fz={11} c="dimmed" mt={4}>คะแนนจริงที่บันทึกไว้</Text>
                  </Box>
                  <Button size="xs" variant="subtle" color="gray" onClick={() => { setCuppingScore(batch.actualCuppingScore!); setEditingScore(true); }}>
                    แก้ไข
                  </Button>
                </Group>
              ) : (
                <Stack gap="sm">
                  <Text size="sm" c="dimmed" lh={1.5}>
                    ชิมแล้วให้คะแนนจริง (SCA) เพื่อให้ครั้งต่อไปทำนายแม่นขึ้น
                  </Text>
                  <Group gap={6} align="flex-end">
                    <NumberInput size="xs" placeholder="เช่น 86.5" min={60} max={100} step={0.5} decimalScale={1} value={cuppingScore} onChange={setCuppingScore} style={{ flex: 1 }} />
                    <Button size="xs" color="muted-gold" loading={savingScore} disabled={!cuppingScore} onClick={handleSubmitCuppingScore}>
                      บันทึก
                    </Button>
                    {editingScore && (
                      <Button size="xs" variant="subtle" color="gray" onClick={() => setEditingScore(false)}>
                        ยกเลิก
                      </Button>
                    )}
                  </Group>
                </Stack>
              )}
            </Card>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 6 }}>
            <Card withBorder radius="lg" padding="md" h="100%">
              <Group gap={6} mb="sm">
                <IconBookmark size={14} color="var(--mantine-color-forest-green-6)" />
                <Text size="xs" fw={700}>บันทึกเป็นสูตร</Text>
              </Group>
              <Stack gap="sm" justify="space-between" h="calc(100% - 32px)">
                <Text size="sm" c="dimmed" lh={1.6}>
                  บันทึกล็อตนี้เป็นสูตรต้นแบบ ครั้งต่อไปที่ทำ {batch.coffeeVariety || 'สายพันธุ์เดิม'} แบบ {processInfo.label} ระบบจะแนะนำค่าที่เคยทำสำเร็จให้ทันที
                </Text>
                <Button size="xs" variant="outline" color="forest-green" leftSection={<IconBookmark size={12} />} loading={savingRecipe} onClick={handleSaveRecipe} fullWidth>
                  บันทึกเป็นสูตร
                </Button>
              </Stack>
            </Card>
          </Grid.Col>
        </Grid>
      )}

      <EditBatchModal batch={batch} opened={editBatchOpened} onClose={() => setEditBatchOpened(false)} onSaved={setBatch} />

      {/* Advance — friendly */}
      <Modal
        opened={advanceOpened}
        onClose={() => setAdvanceOpened(false)}
        title={
          <Box>
            <Text fw={800}>เสร็จขั้นตอนนี้แล้ว?</Text>
            <Text size="xs" c="dimmed">
              {STAGE_FRIENDLY[batch.processingStage]?.th ?? STAGE_LABELS[batch.processingStage]} → {nextStage ? (STAGE_FRIENDLY[nextStage]?.th ?? STAGE_LABELS[nextStage]) : ''}
            </Text>
          </Box>
        }
        size="md"
        centered
        radius="lg"
      >
        <Stack gap="md">
          <Card withBorder bg="warm-ivory.0" radius="md" padding="sm">
            <Group gap="xl">
              <Box>
                <Text fz={10} c="dimmed" ff="'Space Mono', monospace" tt="uppercase">น้ำหนักที่ควรได้</Text>
                <Text fw={700} ff="'Space Mono', monospace">{expectedAtStage.toFixed(1)} กก.</Text>
                <Text fz={10} c="dimmed">เป้าของขั้นนี้</Text>
              </Box>
              <Divider orientation="vertical" />
              <Box>
                <Text fz={10} c="dimmed" ff="'Space Mono', monospace" tt="uppercase">น้ำหนักตอนนี้</Text>
                <Text fw={700} ff="'Space Mono', monospace" c={batch.latestWeight != null ? undefined : 'dimmed'}>{batch.latestWeight?.toFixed(1) ?? '—'} กก.</Text>
                <Text fz={10} c="dimmed">{batch.latestWeight != null ? 'ชั่งล่าสุด' : 'ยังไม่มีข้อมูล'}</Text>
              </Box>
            </Group>
          </Card>

          <NumberInput
            label="ชั่งน้ำหนักตอนนี้ (กก.) *"
            description={`ควรได้ประมาณ ${expectedAtStage.toFixed(1)} กก. — ชั่งจริงแล้วกรอกเลย`}
            placeholder="เช่น 48.5"
            value={advanceWeight}
            onChange={v => setAdvanceWeight(v === '' || v == null ? '' : Number(v))}
            min={0}
            decimalScale={1}
            data-autofocus
          />

          {advanceWeight !== '' && Number(advanceWeight) > 0 && (
            <Card withBorder radius="md" padding="sm" bg={showLossWarning ? 'red.0' : 'forest-green.0'}>
              <Group gap="xs">
                <ThemeIcon size="sm" radius="xl" color={showLossWarning ? 'red' : 'forest-green'} variant="light">
                  {showLossWarning ? <IconAlertTriangle size={14} /> : <IconCircleCheck size={14} />}
                </ThemeIcon>
                <Box>
                  <Text size="sm" fw={700} c={showLossWarning ? 'red.7' : 'forest-green.7'}>
                    {showLossWarning
                      ? `น้ำหนักหายไป ${advanceLossResult.badLossKg.toFixed(1)} กก. มากกว่าปกติ`
                      : 'น้ำหนักอยู่ในเกณฑ์ดี — พร้อมไปขั้นต่อไป'}
                  </Text>
                  <Text fz={12} c="dimmed">
                    ปกติลด {advanceLossResult.goodLossKg.toFixed(1)} กก. {showLossWarning && `· ผิดปกติ ${advanceLossResult.badLossKg.toFixed(1)} กก.`}
                  </Text>
                </Box>
              </Group>
            </Card>
          )}

          {showLossWarning && (
            <>
              <Divider label="บันทึกสาเหตุ (ถ้ามี)" labelPosition="left" />
              <Select
                label="เกิดจากอะไร"
                data={Object.entries(LOSS_CATEGORY_LABELS).map(([v, l]) => ({ value: v, label: l }))}
                value={lossCategory}
                onChange={v => setLossCategory(v as LossCategory)}
                placeholder="เลือกสาเหตุ..."
              />
              <NumberInput
                label="น้ำหนักที่หายไป (กก.)"
                description="ถ้าไม่แน่ใจ ปล่อยตามที่ระบบคำนวณให้ได้"
                value={lossWeight}
                onChange={v => setLossWeight(v === '' || v == null ? '' : Number(v))}
                min={0}
                decimalScale={1}
              />
              <Textarea label="โน้ตสั้นๆ" placeholder="เช่น ฝนสาดตอนตาก" value={lossNotes} onChange={e => setLossNotes(e.currentTarget.value)} rows={2} />
            </>
          )}

          <Group grow>
            <Button variant="default" onClick={() => setAdvanceOpened(false)}>ยกเลิก</Button>
            <Button onClick={handleAdvance} loading={advancingStage} disabled={advanceWeight === '' || Number(advanceWeight) <= 0} color="forest-green" rightSection={<IconArrowRight size={16} />}>
              ยืนยัน ไปขั้นต่อไป
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
}
