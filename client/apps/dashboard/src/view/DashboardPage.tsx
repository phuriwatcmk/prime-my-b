// ─── Dashboard Page ───────────────────────────────────────────
// Friendly, playful dashboard for non-tech users.
// Warm farm tone: big cards, soft radius, plain language + Thai hints.

import {
  Card, Text, Group, Grid, Badge, Stack, Box,
  SimpleGrid, Skeleton, Center, Button, ThemeIcon, Paper,
} from '@mantine/core';
import {
  IconAlertTriangle, IconCircleCheck,
  IconFlask, IconArrowRight, IconLeaf, IconMoodSmile,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../state/store';
import type { BatchRecord, AlertSeverity } from '../state/Model';
import { AlertGuidelineButton } from './AlertGuidelineModal';

// ─── Friendly helpers ─────────────────────────────────────────
const PROCESS_META: Record<string, { label: string; th: string; emoji: string; color: string }> = {
  washed:    { label: 'Washed',    th: 'ล้างน้ำ',  emoji: '💧', color: 'blue' },
  natural:   { label: 'Natural',   th: 'ตากแห้ง',  emoji: '☀️', color: 'yellow' },
  honey:     { label: 'Honey',     th: 'ฮันนี่',   emoji: '🍯', color: 'orange' },
  anaerobic: { label: 'Anaerobic', th: 'หมักไร้อากาศ', emoji: '🫙', color: 'violet' },
};

const PROCESS_COLORS: Record<string, string> = {
  washed: 'blue',
  natural: 'yellow',
  honey: 'orange',
  anaerobic: 'violet',
};

// ─── Stat Card — big, warm, icon-filled ────────────────────────
function StatCard({ label, th, value, icon: Icon, sub, color, bg }: {
  label: string; th?: string; value: number | string; icon: React.ElementType; sub?: string; color?: string; bg?: string;
}) {
  return (
    <Card withBorder padding="lg" radius="lg" style={{ background: '#ffffff', boxShadow: '0 2px 12px rgba(30,61,47,0.06)' }}>
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <Box style={{ flex: 1 }}>
          <Group gap={6} mb={4}>
            <Text size="sm" fw={700} c="dimmed" style={{ letterSpacing: '0.02em' }}>{label}</Text>
            {th && <Text size="xs" c="dimmed" style={{ opacity: 0.7 }}>· {th}</Text>}
          </Group>
          <Text fw={800} lh={1} c={color} style={{ fontFamily: "'Montserrat', sans-serif", fontSize: 28 }}>
            {value}
          </Text>
          {sub && (
            <Text size="xs" c="dimmed" mt={6} lh={1.4}>
              {sub}
            </Text>
          )}
        </Box>
        <ThemeIcon size={42} radius="xl" variant="light" color={bg ?? 'forest-green'} style={{ flexShrink: 0 }}>
          <Icon size={20} stroke={1.8} />
        </ThemeIcon>
      </Group>
    </Card>
  );
}

// ─── Batch Row — playful card with emoji + plain metrics ───────
function BatchRow({ batch }: { batch: BatchRecord }) {
  const navigate = useNavigate();
  const meta = PROCESS_META[batch.processType] ?? { label: batch.processType, th: '', emoji: '☕', color: 'gray' };
  return (
    <Card
      withBorder
      padding="md"
      radius="lg"
      style={{ cursor: 'pointer', transition: 'all 0.2s ease', background: '#ffffff' }}
      onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 8px 24px rgba(30,61,47,0.10)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.boxShadow = '0 2px 12px rgba(30,61,47,0.06)'; e.currentTarget.style.transform = 'none'; }}
      onClick={() => navigate(`/batches/${batch.id}`)}
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <Box style={{ flex: 1, minWidth: 0 }}>
          <Group gap="xs" mb={6} wrap="wrap">
            <Box
              w={28} h={28}
              bg={`${meta.color}.1`}
              c={`${meta.color}.7`}
              style={{ borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}
            >
              {meta.emoji}
            </Box>
            <Text size="sm" fw={700} truncate>
              {batch.name}
            </Text>
            <Badge size="sm" variant="light" color={meta.color} radius="xl" tt="none">
              {meta.label} {meta.th ? `· ${meta.th}` : ''}
            </Badge>
            {batch.currentStage && (
              <Badge size="xs" variant="dot" color="forest-green" tt="none">
                {batch.currentStage}
              </Badge>
            )}
          </Group>
          <Group gap="md" mt={8} wrap="wrap">
            <Group gap={6}>
              <Text size="xs">🧪</Text>
              <Box>
                <Text fz={10} c="dimmed" lh={1}>กรด · pH</Text>
                <Text size="sm" fw={700}>{batch.latestPh?.toFixed(2) ?? '—'}</Text>
              </Box>
            </Group>
            <Group gap={6}>
              <Text size="xs">🌡️</Text>
              <Box>
                <Text fz={10} c="dimmed" lh={1}>อุณหภูมิ</Text>
                <Text size="sm" fw={700}>{batch.latestTemp != null ? `${batch.latestTemp.toFixed(1)}°` : '—'}</Text>
              </Box>
            </Group>
            <Group gap={6}>
              <Text size="xs">⚖️</Text>
              <Box>
                <Text fz={10} c="dimmed" lh={1}>น้ำหนัก</Text>
                <Text size="sm" fw={700}>{batch.latestWeight != null ? `${batch.latestWeight.toFixed(1)}kg` : '—'}</Text>
              </Box>
            </Group>
          </Group>
        </Box>
        {batch.predictedScore != null && (
          <Paper bg="muted-gold.0" p="xs" radius="md" withBorder style={{ borderColor: 'var(--mantine-color-muted-gold-2)', flexShrink: 0, textAlign: 'center', minWidth: 64 }}>
            <Text fz={10} c="muted-gold.7" fw={600} tt="uppercase">คะแนน</Text>
            <Text size="lg" fw={800} c="muted-gold.7" lh={1}>
              {batch.predictedScore.toFixed(1)}
            </Text>
            <Text fz={9} c="dimmed">/ 100</Text>
          </Paper>
        )}
      </Group>
    </Card>
  );
}

// ─── Alert Row — plain language, warm ──────────────────────────
function AlertRow({ alert }: { alert: any }) {
  const severity = alert.severity as AlertSeverity;
  const borderColor: Record<AlertSeverity, string> = {
    critical: 'red.5',
    high: 'orange.5',
    medium: 'yellow.5',
    low: 'blue.5',
  };
  const emoji: Record<AlertSeverity, string> = {
    critical: '🚨',
    high: '⚠️',
    medium: '💡',
    low: 'ℹ️',
  };

  return (
    <Box
      p="sm"
      style={{
        borderRadius: 'var(--mantine-radius-md)',
        backgroundColor: '#ffffff',
        border: '1px solid var(--mantine-color-warm-ivory-4)',
        borderLeft: `4px solid var(--mantine-color-${borderColor[severity] ?? 'gray-5'})`,
      }}
    >
      <Group gap={6} mb={2}>
        <Text size="xs">{emoji[severity] ?? '🔔'}</Text>
        <Text size="xs" fw={700} tt="capitalize">
          {(alert.type as string || '').replace(/_/g, ' ')}
        </Text>
        <Badge size="xs" variant="light" color={severity === 'critical' ? 'red' : severity === 'high' ? 'orange' : 'gray'} tt="none" ml="auto">
          {severity}
        </Badge>
      </Group>
      <Text size="xs" c="dimmed" lineClamp={2} lh={1.5}>
        {alert.message}
      </Text>
    </Box>
  );
}

// ─── Dashboard Page Component ─────────────────────────────────
export function DashboardPage() {
  const state = useStore();
  const navigate = useNavigate();

  const activeBatches = state.batches.filter(b => b.status === 'active');
  const summary = state.summary;

  return (
    <Box p={{ base: 'md', md: 'xl' }} maw={1100} mx="auto">
      <Stack gap="lg">
        {/* Warm welcome header */}
        <Paper radius="lg" p="lg" withBorder style={{ background: 'linear-gradient(135deg, #fefdfb 0%, #fdf6e6 100%)', borderColor: 'var(--mantine-color-warm-ivory-4)' }}>
          <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
            <Box style={{ flex: 1, minWidth: 240 }}>
              <Group gap={8} mb={4}>
                <Text size="lg">☕</Text>
                <Text size="xl" fw={800} lh={1.2} style={{ fontFamily: "'Montserrat', sans-serif" }}>
                  สวัสดีครับ — Fermentation Copilot
                </Text>
              </Group>
              <Text size="sm" c="dimmed" lh={1.5}>
                ดูแลการหมักให้ง่ายขึ้น <Text component="span" size="sm" c="forest-green.7" fw={600}>ไม่ต้องจำตัวเลขเยอะ</Text> — เราแปลค่าวิทยาศาสตร์เป็นภาษาชาวสวนให้แล้ว
              </Text>
              <Text size="xs" c="dimmed" mt={6} style={{ opacity: 0.8 }}>
                {new Date().toLocaleDateString('th-TH', {
                  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                })}
              </Text>
            </Box>
            <Stack gap={6} align="flex-end" style={{ flexShrink: 0 }}>
              <Button
                size="sm"
                radius="xl"
                color="forest-green"
                rightSection={<IconArrowRight size={16} />}
                onClick={() => navigate('/batches')}
                style={{ boxShadow: '0 4px 12px rgba(30,61,47,0.18)' }}
              >
                ดูแลแบตช์ของฉัน
              </Button>
              <Text size="xs" c="dimmed">แตะเพื่อดูทั้งหมด →</Text>
            </Stack>
          </Group>
        </Paper>

        {/* Stat Cards */}
        {state.loading && !summary ? (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} height={108} radius="lg" />
            ))}
          </SimpleGrid>
        ) : (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
            <StatCard
              label="กำลังหมัก"
              th="Active"
              value={summary?.activeBatches ?? activeBatches.length}
              icon={IconLeaf}
              sub="แบตช์ที่กำลังทำงานอยู่"
              color="var(--mantine-color-forest-green-6)"
              bg="forest-green"
            />
            <StatCard
              label="ทำเสร็จแล้ว"
              th="Completed"
              value={summary?.completedBatches ?? 0}
              icon={IconCircleCheck}
              sub="ทั้งหมดที่เสร็จแล้ว"
              bg="gray"
            />
            <StatCard
              label="ต้องดู"
              th="Alerts"
              value={summary?.unacknowledgedAlerts ?? 0}
              icon={IconAlertTriangle}
              sub={(summary?.unacknowledgedAlerts ?? 0) > 0 ? 'มีเรื่องให้รีบดู!' : 'ทุกอย่างปกติ เยี่ยมเลย 🎉'}
              color={(summary?.unacknowledgedAlerts ?? 0) > 0 ? 'var(--mantine-color-red-6)' : undefined}
              bg={(summary?.unacknowledgedAlerts ?? 0) > 0 ? 'red' : 'forest-green'}
            />
            <StatCard
              label="คะแนนเฉลี่ย"
              th="Avg Score"
              value={summary?.avgPredictedScore != null ? summary.avgPredictedScore.toFixed(1) : '—'}
              icon={IconMoodSmile}
              sub="ยิ่งสูงยิ่งอร่อย"
              color="var(--mantine-color-muted-gold-7)"
              bg="muted-gold"
            />
          </SimpleGrid>
        )}

        {/* Main Content Grid */}
        <Grid gutter="lg">
          {/* Active Batches (2/3 width) */}
          <Grid.Col span={{ base: 12, lg: 8 }}>
            <Stack gap="sm">
              <Group justify="space-between">
                <Group gap={6}>
                  <Text size="sm" fw={700} c="forest-green.7">🌱 แบตช์ที่กำลังหมัก</Text>
                  <Badge size="xs" variant="light" color="forest-green" radius="xl">{activeBatches.length} รายการ</Badge>
                </Group>
                <Button
                  size="xs" variant="subtle" color="forest-green" radius="xl"
                  rightSection={<IconArrowRight size={12} />}
                  onClick={() => navigate('/batches')}
                >
                  ดูทั้งหมด
                </Button>
              </Group>

              {state.loading && state.batches.length === 0 ? (
                <Stack gap="xs">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} height={96} radius="lg" />
                  ))}
                </Stack>
              ) : activeBatches.length === 0 ? (
                <Card withBorder p="xl" radius="lg" style={{ background: '#fff' }}>
                  <Center>
                    <Stack align="center" gap="sm">
                      <Box w={56} h={56} bg="warm-ivory.2" style={{ borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>🌱</Box>
                      <Text size="sm" fw={600}>ยังไม่มีแบตช์ที่กำลังหมัก</Text>
                      <Text size="xs" c="dimmed" ta="center" maw={300} lh={1.5}>
                        เริ่มแบตช์ใหม่ได้เลย — เราจะคอยบอกว่าต้องทำอะไรต่อ ทีละขั้นตอน
                      </Text>
                      <Button size="xs" radius="xl" color="forest-green" leftSection={<IconFlask size={14} />} onClick={() => navigate('/batches')}>
                        สร้างแบตช์แรก
                      </Button>
                    </Stack>
                  </Center>
                </Card>
              ) : (
                <Stack gap="sm">
                  {activeBatches.slice(0, 5).map(batch => (
                    <BatchRow key={batch.id} batch={batch} />
                  ))}
                </Stack>
              )}
            </Stack>
          </Grid.Col>

          {/* Sidebar (1/3 width) */}
          <Grid.Col span={{ base: 12, lg: 4 }}>
            <Stack gap="lg">
              {/* Process Breakdown — friendly */}
              {summary?.processByType && summary.processByType.length > 0 && (
                <Stack gap="xs">
                  <Text size="sm" fw={700} c="forest-green.7">🫘 แยกตามวิธีหมัก</Text>
                  <Card withBorder p="md" radius="lg" style={{ background: '#fff' }}>
                    <Stack gap="sm">
                      {summary.processByType.map(p => {
                        const m = PROCESS_META[p.processType] ?? { label: p.processType, emoji: '☕', color: 'gray' };
                        return (
                          <Group key={p.processType} justify="space-between">
                            <Group gap="xs">
                              <Text size="xs">{m.emoji}</Text>
                              <Text size="sm" fw={600}>{m.label}</Text>
                              <Text size="xs" c="dimmed">· {m.th}</Text>
                            </Group>
                            <Badge size="sm" variant="light" color={m.color as any} radius="xl">{p.count}</Badge>
                          </Group>
                        );
                      })}
                    </Stack>
                  </Card>
                </Stack>
              )}

              {/* Recent Alerts — friendlier */}
              <Stack gap="xs">
                <Group justify="space-between">
                  <Group gap={6}>
                    <Text size="sm" fw={700} c="forest-green.7">🔔 แจ้งเตือนล่าสุด</Text>
                    <AlertGuidelineButton size={14} />
                  </Group>
                  <Button size="xs" variant="subtle" color="forest-green" radius="xl" onClick={() => navigate('/alerts')}>
                    ดูทั้งหมด
                  </Button>
                </Group>

                {state.loading ? (
                  <Skeleton height={120} radius="lg" />
                ) : (summary?.recentAlerts?.length ?? 0) === 0 ? (
                  <Card withBorder p="lg" radius="lg" style={{ background: '#fff', borderStyle: 'dashed' }}>
                    <Center>
                      <Stack align="center" gap={4}>
                        <Text size="xl">✨</Text>
                        <Text size="sm" fw={600} c="forest-green.7">ไม่มีแจ้งเตือนค้าง</Text>
                        <Text size="xs" c="dimmed">ทุกอย่างเรียบร้อยดี</Text>
                      </Stack>
                    </Center>
                  </Card>
                ) : (
                  <Stack gap={8}>
                    {summary!.recentAlerts.map(alert => (
                      <AlertRow key={alert.id} alert={alert} />
                    ))}
                  </Stack>
                )}
              </Stack>

              {/* Help card — playful */}
              <Card withBorder radius="lg" p="md" style={{ background: 'var(--mantine-color-warm-ivory-1)', borderStyle: 'dashed' }}>
                <Group gap="xs" mb={4}>
                  <Text size="sm">💡</Text>
                  <Text size="sm" fw={700}>มือใหม่?</Text>
                </Group>
                <Text size="xs" c="dimmed" lh={1.6}>
                  แตะที่แบตช์เพื่อดูคำแนะนำทีละขั้น — ไม่ต้องรู้ค่า pH ก็ทำได้
                </Text>
              </Card>
            </Stack>
          </Grid.Col>
        </Grid>
      </Stack>
    </Box>
  );
}
