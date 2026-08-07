// ─── Financials Page ──────────────────────────────────────────
import {
  Card, Text, Stack, Box, SimpleGrid, Group,
  Badge, Progress,
} from '@mantine/core';
import { IconCoin, IconChartBar, IconTrendingUp, IconShieldCheck } from '@tabler/icons-react';
import { useStore } from '../state/store';

function StatCard({ label, value, icon: Icon, sub, color }: {
  label: string; value: string; icon: React.ElementType; sub?: string; color?: string;
}) {
  return (
    <Card shadow="xs" padding="lg" radius="md" withBorder>
      <Group justify="space-between" align="flex-start">
        <Box>
          <Text size="xs" ff="'Space Mono', monospace" c="dimmed" tt="uppercase" lts="0.06em">
            {label}
          </Text>
          <Text size="xl" fw={800} mt={4} c={color}>{value}</Text>
          {sub && <Text size="xs" c="dimmed" mt={2}>{sub}</Text>}
        </Box>
        <Icon size={18} stroke={1.5} color="var(--mantine-color-dimmed)" />
      </Group>
    </Card>
  );
}

export function FinancialsPage() {
  const state = useStore();
  const lossSummary = state.lossSummary;

  return (
    <Box p={{ base: 'md', md: 'xl' }} maw={1100} mx="auto">
      <Stack gap="lg">
        <Card radius="xl" padding="lg" style={{ background: 'linear-gradient(135deg, #1e3d2f 0%, #2d5a44 100%)', border: 'none', position: 'relative', overflow: 'hidden' }}>
          <Box style={{ position: 'absolute', inset: 0, background: 'radial-gradient(520px 200px at 88% 0%, rgba(203,166,90,0.16), transparent 60%)', pointerEvents: 'none' }} />
          <Box style={{ position: 'relative' }}>
            <Badge size="xs" variant="white" color="muted-gold" ff="'Space Mono', monospace" styles={{ root: { fontWeight: 700 } }} mb={6}>Economics</Badge>
            <Text size="xl" fw={800} c="white" style={{ letterSpacing: '-0.02em' }}>Financials</Text>
            <Text size="xs" c="white" mt={6} style={{ opacity: 0.74 }} maw={520}>
              Loss economics and sensor ROI — where green harvests pay back the kit investment.
            </Text>
          </Box>
        </Card>

        {/* Season Summary */}
        <SimpleGrid cols={{ base: 1, md: 4 }} spacing="sm">
          <StatCard
            label="Cherry Input"
            value={`${(lossSummary?.totalCherryKg ?? 0).toFixed(0)} kg`}
            icon={IconChartBar}
          />
          <StatCard
            label="Good Loss"
            value={`${(lossSummary?.goodLossKg ?? 0).toFixed(0)} kg`}
            icon={IconShieldCheck}
            sub="expected process reduction"
            color="var(--mantine-color-forest-green-6)"
          />
          <StatCard
            label="Bad Loss"
            value={`${(lossSummary?.badLossKg ?? 0).toFixed(1)} kg`}
            icon={IconTrendingUp}
            sub={`$${(lossSummary?.lossValueEstimate ?? 0).toFixed(2)} value lost`}
            color={(lossSummary?.badLossKg ?? 0) > 0 ? 'var(--mantine-color-red-6)' : undefined}
          />
          <StatCard
            label="Prevented"
            value={`$${(lossSummary?.lossPreventedValue ?? 0).toFixed(2)}`}
            icon={IconCoin}
            sub={`${(lossSummary?.lossPreventedKg ?? 0).toFixed(1)} kg saved`}
            color="var(--mantine-color-muted-gold-6)"
          />
        </SimpleGrid>

        {/* Loss by Stage */}
        {lossSummary?.lossByStage && lossSummary.lossByStage.length > 0 && (
          <Card withBorder>
            <Text size="xs" ff="'Space Mono', monospace" c="dimmed" tt="uppercase" lts="0.06em" mb="md">
              Loss by Processing Stage
            </Text>
            <Stack gap="md">
              {lossSummary.lossByStage.map(s => {
                const totalKg = s.goodLossKg + s.badLossKg;
                const goodPct = totalKg > 0 ? (s.goodLossKg / totalKg) * 100 : 0;
                const badPct = totalKg > 0 ? (s.badLossKg / totalKg) * 100 : 0;
                return (
                  <Box key={s.stage}>
                    <Group justify="space-between" mb={4}>
                      <Group gap="xs">
                        <Text size="xs" fw={600}>{s.stageLabel}</Text>
                        <Badge size="xs" variant="light" color={s.badLossKg > 0 ? 'red' : 'green'}>
                          {s.badLossPercent.toFixed(1)}% bad
                        </Badge>
                      </Group>
                      <Text size="xs" ff="'Space Mono', monospace" c="dimmed">
                        ${s.valueAtRisk.toFixed(2)}
                      </Text>
                    </Group>
                    <Progress value={100} size="md" radius="xl"
                      styles={{ root: { backgroundColor: 'var(--mantine-color-warm-ivory-3)' } }}
                    >
                      <Progress.Section value={goodPct} color="forest-green" />
                      <Progress.Section value={badPct} color="red" />
                    </Progress>
                    <Group justify="space-between" mt={4}>
                      <Text fz={9} c="dimmed">
                        {s.actualWeightKg.toFixed(0)}/{s.initialWeightKg.toFixed(0)} kg
                      </Text>
                      <Text fz={9} c="dimmed" ff="'Space Mono', monospace">
                        expected {s.expectedWeightKg.toFixed(0)} kg
                      </Text>
                    </Group>
                  </Box>
                );
              })}
            </Stack>
          </Card>
        )}

        {/* Loss by Category */}
        {lossSummary?.lossByCategory && lossSummary.lossByCategory.length > 0 && (
          <Card withBorder>
            <Text size="xs" ff="'Space Mono', monospace" c="dimmed" tt="uppercase" lts="0.06em" mb="md">
              Loss by Category
            </Text>
            <Stack gap="xs">
              {lossSummary.lossByCategory.map(c => (
                <Group key={c.category} justify="space-between">
                  <Group gap="xs">
                    <Text size="sm">{c.categoryLabel}</Text>
                    <Badge size="xs" variant="outline">{c.count}x</Badge>
                  </Group>
                  <Group gap="xs">
                    <Text size="sm" fw={600} ff="'Space Mono', monospace">
                      {c.weightKg.toFixed(1)} kg
                    </Text>
                    <Text size="xs" c="dimmed" ff="'Space Mono', monospace">
                      ${c.value.toFixed(2)}
                    </Text>
                  </Group>
                </Group>
              ))}
            </Stack>
          </Card>
        )}

        {/* ROI Section */}
        <Card withBorder>
          <Text size="xs" ff="'Space Mono', monospace" c="dimmed" tt="uppercase" lts="0.06em" mb="md">
            Sensor Investment ROI
          </Text>
          <SimpleGrid cols={{ base: 1, md: 3 }} spacing="sm">
            <Box>
              <Text size="xs" c="dimmed">Kit Investment</Text>
              <Text size="lg" fw={800} ff="'Space Mono', monospace">
                ${(lossSummary?.sensorInvestment ?? 0).toFixed(0)}
              </Text>
            </Box>
            <Box>
              <Text size="xs" c="dimmed">Loss Prevented</Text>
              <Text size="lg" fw={800} ff="'Space Mono', monospace" c="forest-green.6">
                ${(lossSummary?.lossPreventedValue ?? 0).toFixed(2)}
              </Text>
            </Box>
            <Box>
              <Text size="xs" c="dimmed">Return on Investment</Text>
              <Text size="lg" fw={800} ff="'Space Mono', monospace"
                c={(lossSummary?.roi ?? 0) > 0 ? 'muted-gold.6' : 'dimmed'}
              >
                {lossSummary?.roi != null ? `${lossSummary.roi > 0 ? '+' : ''}${lossSummary.roi.toFixed(0)}%` : '—'}
              </Text>
            </Box>
          </SimpleGrid>
        </Card>
      </Stack>
    </Box>
  );
}
