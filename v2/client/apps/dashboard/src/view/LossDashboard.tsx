// ─── Loss Dashboard ───────────────────────────────────────────
// Primary dashboard for the loss reduction monitor.
// Shows value at risk, loss map, and alert status.

import {
  Card, Text, Group, Grid, Badge, Stack, Box,
  SimpleGrid, Skeleton, Center,
  Progress,
} from '@mantine/core';
import {
  IconAlertTriangle, IconShieldCheck, IconTrendingUp,
  IconRadar2,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../state/store';
import type { BatchRecord, AlertTier } from '../state/Model';
import { AlertGuidelineButton } from './AlertGuidelineModal';

const PROCESS_COLORS: Record<string, string> = {
  washed: 'blue',
  natural: 'yellow',
  honey: 'orange',
  anaerobic: 'violet',
};

const TIER_COLORS: Record<AlertTier, string> = {
  red: 'red',
  yellow: 'yellow',
  green: 'green',
};

function StatCard({ label, value, icon: Icon, sub, color }: {
  label: string;
  value: number | string;
  icon: React.ElementType;
  sub?: string;
  color?: string;
}) {
  return (
    <Card shadow="xs" padding="lg" radius="md" withBorder>
      <Group justify="space-between" align="flex-start">
        <Box>
          <Text size="xs" ff="'Space Mono', monospace" c="dimmed" tt="uppercase" lts="0.06em">
            {label}
          </Text>
          <Text size="xl" fw={800} mt={4} c={color}>
            {value}
          </Text>
          {sub && (
            <Text size="xs" c="dimmed" mt={2}>{sub}</Text>
          )}
        </Box>
        <Box
          bg="warm-ivory.3"
          style={{
            borderRadius: 'var(--mantine-radius-md)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: 30, height: 30, flexShrink: 0,
          }}
        >
          <Icon size={18} stroke={1.5} color="var(--mantine-color-dimmed)" />
        </Box>
      </Group>
    </Card>
  );
}

function ZoneRow({ batch }: { batch: BatchRecord }) {
  const navigate = useNavigate();
  const worstTier = batch.humidityPercent != null && batch.humidityPercent > 70 ? 'red'
    : batch.rainDetected ? 'red'
    : batch.latestTemp != null && batch.latestTemp > 30 ? 'yellow'
    : batch.latestPh != null && batch.latestPh < 4.0 ? 'yellow'
    : 'green';

  const goodLoss = batch.goodLossKg ?? 0;
  const badLoss = batch.badLossKg ?? 0;
  const totalLoss = goodLoss + badLoss;
  const badPct = totalLoss > 0 ? (badLoss / totalLoss) * 100 : 0;
  const goodPct = totalLoss > 0 ? (goodLoss / totalLoss) * 100 : 0;

  return (
    <Card
      withBorder padding="md"
      style={{ cursor: 'pointer', transition: 'box-shadow 0.15s ease' }}
      onMouseEnter={(e) => { e.currentTarget.style.boxShadow = 'var(--mantine-shadow-md)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.boxShadow = ''; }}
      onClick={() => navigate(`/zones/${batch.id}`)}
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <Box style={{ flex: 1, minWidth: 0 }}>
          <Group gap="xs" mb={4}>
            <Box
              w={10} h={10}
              bg={TIER_COLORS[worstTier]}
              style={{ borderRadius: '50%', flexShrink: 0 }}
            />
            <Text size="sm" fw={600} truncate>{batch.name}</Text>
            <Badge size="xs" variant="light" color={PROCESS_COLORS[batch.processType]} tt="capitalize">
              {batch.processType}
            </Badge>
            <Badge size="xs" variant="outline" tt="capitalize" ff="'Space Mono', monospace">
              {batch.processingStage?.replace(/_/g, ' ') ?? '—'}
            </Badge>
          </Group>

          {/* Mini weight loss bar */}
          {totalLoss > 0 && (
            <Box mt={6}>
              <Group justify="space-between" mb={2}>
                <Text fz={9} c="dimmed" ff="'Space Mono', monospace">
                  Weight Loss
                </Text>
                <Text fz={9} c={badLoss > 0 ? 'red.6' : 'dimmed'} ff="'Space Mono', monospace">
                  {badLoss > 0 ? `${badLoss.toFixed(1)}kg bad` : 'on track'}
                </Text>
              </Group>
              <Progress
                value={100}
                size="sm"
                radius="xl"
                styles={{
                  root: { backgroundColor: 'var(--mantine-color-warm-ivory-3)' },
                }}
              >
                <Progress.Section value={goodPct} color="forest-green" />
                <Progress.Section value={badPct} color="red" />
              </Progress>
            </Box>
          )}

          {/* Key metrics */}
          <Group gap="lg" mt={8}>
            <Metric label="pH" value={batch.latestPh?.toFixed(2)} warn={batch.latestPh != null && batch.latestPh < 4.0} />
            <Metric label="°C" value={batch.latestTemp?.toFixed(1)} warn={batch.latestTemp != null && batch.latestTemp > 30} />
            <Metric label="kg" value={batch.latestWeight?.toFixed(1)} />
            {batch.humidityPercent != null && (
              <Metric label="RH%" value={batch.humidityPercent.toFixed(0)} warn={batch.humidityPercent > 65} />
            )}
          </Group>
        </Box>

        <Box ta="right" style={{ flexShrink: 0 }}>
          <Text size="xs" c="dimmed" ff="'Space Mono', monospace">value at risk</Text>
          <Text size="lg" fw={800} c={batch.lossValueEstimate && batch.lossValueEstimate > 0 ? 'red.6' : 'muted-gold.6'}>
            ${(batch.lossValueEstimate ?? 0).toFixed(2)}
          </Text>
        </Box>
      </Group>
    </Card>
  );
}

function Metric({ label, value, warn }: { label: string; value?: string | null; warn?: boolean }) {
  return (
    <Box>
      <Text fz={9} c="dimmed" ff="'Space Mono', monospace">{label}</Text>
      <Text size="sm" fw={700} ff="'Space Mono', monospace" c={warn ? 'red.6' : undefined}>
        {value ?? '—'}
      </Text>
    </Box>
  );
}

function TierBadge({ tier, count }: { tier: AlertTier; count: number }) {
  const colors: Record<AlertTier, string> = { red: 'red', yellow: 'yellow', green: 'green' };
  const icons: Record<AlertTier, string> = { red: '●', yellow: '●', green: '●' };
  return (
    <Card withBorder padding="sm" style={{ flex: 1 }}>
      <Group justify="space-between">
        <Group gap="xs">
          <Text c={`${colors[tier]}.6`} size="sm">{icons[tier]}</Text>
          <Text size="xs" tt="capitalize">{tier}</Text>
        </Group>
        <Text size="lg" fw={800} ff="'Space Mono', monospace">{count}</Text>
      </Group>
    </Card>
  );
}

function LossCategoryBadge({ label, value }: { label: string; value: string }) {
  return (
    <Group justify="space-between">
      <Text size="xs" c="dimmed">{label}</Text>
      <Text size="xs" fw={600} ff="'Space Mono', monospace">{value}</Text>
    </Group>
  );
}

export function LossDashboard() {
  const state = useStore();
  const navigate = useNavigate();
  const lossSummary = state.lossSummary;
  const activeBatches = state.lots.filter((b: any) => b.status === 'active');

  const roiO = lossSummary?.roi;

  return (
    <Box p="xl" maw={1100} mx="auto">
      <Stack gap="lg">
        {/* Header */}
        <Box>
          <Text size="xl" fw={800} lh={1.2}>
            Loss Reduction Monitor
          </Text>
          <Text size="xs" c="dimmed" ff="'Space Mono', monospace" mt={2}>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
            })}
          </Text>
        </Box>

        {/* Stat Cards */}
        {state.loading ? (
          <SimpleGrid cols={{ base: 2, lg: 4 }} spacing="md">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} height={100} radius="md" />
            ))}
          </SimpleGrid>
        ) : (
          <SimpleGrid cols={{ base: 2, lg: 4 }} spacing="md">
            <StatCard
              label="Value at Risk"
              value={`$${(lossSummary?.lossValueEstimate ?? 0).toFixed(2)}`}
              icon={IconAlertTriangle}
              sub={`${(lossSummary?.badLossKg ?? 0).toFixed(1)}kg bad loss`}
              color={(lossSummary?.lossValueEstimate ?? 0) > 0 ? 'var(--mantine-color-red-6)' : undefined}
            />
            <StatCard
              label="Loss Prevented"
              value={`$${(lossSummary?.lossPreventedValue ?? 0).toFixed(2)}`}
              icon={IconShieldCheck}
              sub={`${(lossSummary?.lossPreventedKg ?? 0).toFixed(1)}kg saved`}
              color="var(--mantine-color-forest-green-6)"
            />
            <StatCard
              label="Active Zones"
              value={lossSummary?.activeZones ?? activeBatches.length}
              icon={IconRadar2}
              sub={`${(lossSummary?.totalCherryKg ?? 0).toFixed(0)}kg cherry`}
            />
            <StatCard
              label="Kit ROI"
              value={roiO != null ? `${roiO > 0 ? '+' : ''}${roiO.toFixed(0)}%` : '—'}
              icon={IconTrendingUp}
              sub="sensor investment"
              color={roiO != null && roiO > 0 ? 'var(--mantine-color-muted-gold-6)' : undefined}
            />
          </SimpleGrid>
        )}

        {/* Main Content Grid */}
        <Grid gutter="lg">
          {/* Loss Risk Map (2/3 width) */}
          <Grid.Col span={{ base: 12, lg: 8 }}>
            <Stack gap="sm">
              <Group justify="space-between">
                <Text size="xs" fw={600} tt="uppercase" lts="0.08em" c="dimmed" ff="'Space Mono', monospace">
                  Loss Risk Map
                </Text>
                <Text size="xs" c="forest-green.6" style={{ cursor: 'pointer' }}
                  onClick={() => navigate('/zones')}
                >
                  View all zones →
                </Text>
              </Group>

              {state.loading && state.lots.length === 0 ? (
                <Stack gap="xs">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} height={100} radius="md" />
                  ))}
                </Stack>
              ) : activeBatches.length === 0 ? (
                <Card withBorder p="xl">
                  <Center>
                    <Stack align="center">
                      <IconRadar2 size={32} color="var(--mantine-color-dimmed)" />
                      <Text size="sm" c="dimmed">No active monitoring zones</Text>
                      <Text size="xs" c="forest-green.6" style={{ cursor: 'pointer' }}
                        onClick={() => navigate('/zones')}
                      >
                        Go to Zones →
                      </Text>
                    </Stack>
                  </Center>
                </Card>
              ) : (
                <Stack gap="xs">
                  {activeBatches.slice(0, 5).map(batch => (
                    <ZoneRow key={batch.id} batch={batch} />
                  ))}
                </Stack>
              )}
            </Stack>
          </Grid.Col>

          {/* Sidebar (1/3 width) */}
          <Grid.Col span={{ base: 12, lg: 4 }}>
            <Stack gap="lg">
              {/* Alerts by Tier */}
              <Stack gap="xs">
                <Text size="xs" fw={600} tt="uppercase" lts="0.08em" c="dimmed" ff="'Space Mono', monospace">
                  Alerts by Tier
                </Text>
                <Group gap="xs" wrap="nowrap">
                  <TierBadge tier="red" count={lossSummary?.alertsByTier?.red ?? 0} />
                  <TierBadge tier="yellow" count={lossSummary?.alertsByTier?.yellow ?? 0} />
                  <TierBadge tier="green" count={lossSummary?.alertsByTier?.green ?? 0} />
                </Group>
              </Stack>

              {/* Loss by Category */}
              {lossSummary?.lossByCategory && lossSummary.lossByCategory.length > 0 && (
                <Stack gap="xs">
                  <Text size="xs" fw={600} tt="uppercase" lts="0.08em" c="dimmed" ff="'Space Mono', monospace">
                    Loss by Category
                  </Text>
                  <Card withBorder p="md">
                    <Stack gap="xs">
                      {lossSummary.lossByCategory.slice(0, 5).map(c => (
                        <LossCategoryBadge
                          key={c.category}
                          label={c.categoryLabel}
                          value={`${c.weightKg.toFixed(1)}kg (${c.count}x)`}
                        />
                      ))}
                    </Stack>
                  </Card>
                </Stack>
              )}

              {/* Recent Alerts */}
              <Stack gap="xs">
                <Group justify="space-between">
                  <Group gap="xs">
                    <Text size="xs" fw={600} tt="uppercase" lts="0.08em" c="dimmed" ff="'Space Mono', monospace">
                      Recent Alerts
                    </Text>
                    <AlertGuidelineButton size={12} />
                  </Group>
                  <Text size="xs" c="forest-green.6" style={{ cursor: 'pointer' }}
                    onClick={() => navigate('/alerts')}
                  >
                    View all →
                  </Text>
                </Group>

                {(lossSummary?.recentAlerts?.length ?? 0) === 0 ? (
                  <Card withBorder p="md">
                    <Center>
                      <Stack align="center" gap={4}>
                        <IconShieldCheck size={20} color="var(--mantine-color-muted-gold-6)" />
                        <Text size="xs" c="dimmed">No unresolved alerts</Text>
                      </Stack>
                    </Center>
                  </Card>
                ) : (
                  <Stack gap={6}>
                    {lossSummary?.recentAlerts?.slice(0, 4).map((alert: any) => (
                      <Box
                        key={alert.id}
                        p="sm"
                        style={{
                          borderRadius: 'var(--mantine-radius-sm)',
                          backgroundColor: '#ffffff',
                          border: '1px solid var(--mantine-color-gray-3)',
                          borderLeft: `3px solid var(--mantine-color-${TIER_COLORS[alert.alertTier as AlertTier] ?? 'gray'}-5)`,
                        }}
                      >
                        <Group justify="space-between" mb={2}>
                          <Text size="xs" fw={600} tt="capitalize">
                            {(alert.type as string || '').replace(/_/g, ' ')}
                          </Text>
                          {alert.valueAtRisk > 0 && (
                            <Text size="xs" fw={700} c="red.6" ff="'Space Mono', monospace">
                              ${alert.valueAtRisk.toFixed(2)}
                            </Text>
                          )}
                        </Group>
                        <Text size="xs" c="dimmed" lineClamp={2}>{alert.message}</Text>
                        {alert.responseProtocol && (
                          <Text size="xs" c="forest-green.6" mt={4} fw={500}>
                            {alert.responseProtocol}
                          </Text>
                        )}
                      </Box>
                    ))}
                  </Stack>
                )}
              </Stack>
            </Stack>
          </Grid.Col>
        </Grid>
      </Stack>
    </Box>
  );
}
