// ─── Lot List Page ────────────────────────────────────────────
// Lists all monitoring lots with status, process, and loss data.
// Temporary — will be replaced by Kanban pipeline board in Step 2.

import { useState } from 'react';
import {
  Card, Text, Group, Badge, Stack, Box, Center, Skeleton, Button,
} from '@mantine/core';
import {
  IconPlus, IconRadar2, IconClock, IconCircleCheck,
  IconPlayerPause, IconAlertCircle,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { LotCreationWizard } from './LotCreationWizard';
import { useStore } from '../state/store';
import type { LotStatus, ProcessType } from '../state/Model';

const PROCESS_COLORS: Record<string, string> = {
  washed: 'blue',
  natural: 'yellow',
  honey: 'orange',
  anaerobic: 'violet',
};

const STATUS_CONFIG: Record<LotStatus, { label: string; color: string; icon: React.ElementType }> = {
  active: { label: 'Active', color: 'green', icon: IconCircleCheck },
  completed: { label: 'Completed', color: 'gray', icon: IconCircleCheck },
  paused: { label: 'Paused', color: 'yellow', icon: IconPlayerPause },
  failed: { label: 'Failed', color: 'red', icon: IconAlertCircle },
};

export function BatchListPage() {
  const state = useStore();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<LotStatus | 'all'>('all');
  const [processFilter, setProcessFilter] = useState<ProcessType | 'all'>('all');
  const [newLotOpened, setNewLotOpened] = useState(false);

  const filtered = state.lots.filter(l => {
    if (statusFilter !== 'all' && l.status !== statusFilter) return false;
    if (processFilter !== 'all' && l.processType !== processFilter) return false;
    return true;
  });

  const statusCounts: Record<string, number> = {
    all: state.lots.length,
    active: state.lots.filter(l => l.status === 'active').length,
    completed: state.lots.filter(l => l.status === 'completed').length,
    paused: state.lots.filter(l => l.status === 'paused').length,
    failed: state.lots.filter(l => l.status === 'failed').length,
  };

  return (
    <Box p={{ base: 'md', md: 'xl' }} maw={1000} mx="auto">
      <Stack gap="lg">
        <Card radius="xl" padding="lg" style={{ background: 'linear-gradient(135deg, #1e3d2f 0%, #2d5a44 100%)', border: 'none', position: 'relative', overflow: 'hidden' }}>
          <Box style={{ position: 'absolute', inset: 0, background: 'radial-gradient(500px 200px at 85% 0%, rgba(203,166,90,0.16), transparent 60%)', pointerEvents: 'none' }} />
          <Group justify="space-between" align="flex-start" wrap="nowrap" style={{ position: 'relative' }}>
            <Box>
              <Group gap="xs" mb={6}>
                <Badge size="xs" variant="white" color="forest-green" ff="'Space Mono', monospace" styles={{ root: { fontWeight: 700 } }}>{state.lots.length} lots</Badge>
                <Text fz={10} c="white" style={{ opacity: 0.65 }} ff="'Space Mono', monospace">Season 2025/26</Text>
              </Group>
              <Text size="xl" fw={800} c="white" style={{ letterSpacing: '-0.02em' }}>Monitor Lots</Text>
              <Text size="xs" c="white" mt={4} style={{ opacity: 0.72 }} maw={480}>
                All production lots — filter by status or process, then dive into readings and analysis.
              </Text>
            </Box>
            <Button
              size="sm"
              radius="md"
              variant="white"
              color="forest-green"
              leftSection={<IconPlus size={14} />}
              styles={{ root: { fontWeight: 700 } }}
              onClick={() => setNewLotOpened(true)}
            >
              New Lot
            </Button>
          </Group>
        </Card>

        <Group gap={4} bg="warm-ivory.2" p={4} style={{ borderRadius: 'var(--mantine-radius-md)', width: 'fit-content' }}>
          {(['all', 'active', 'completed', 'paused', 'failed'] as const).map(s => (
            <Box
              key={s}
              px="sm" py={4}
              bg={statusFilter === s ? 'white' : 'transparent'}
              style={{
                borderRadius: 'var(--mantine-radius-sm)',
                cursor: 'pointer',
                boxShadow: statusFilter === s ? 'var(--mantine-shadow-xs)' : 'none',
                transition: 'all 0.15s ease',
              }}
              onClick={() => setStatusFilter(s)}
            >
              <Text
                size="xs"
                ff="'Space Mono', monospace"
                fw={statusFilter === s ? 600 : 400}
                c={statusFilter === s ? 'forest-green.9' : 'dimmed'}
              >
                {s === 'all' ? `All (${statusCounts.all})` : `${s} (${statusCounts[s]})`}
              </Text>
            </Box>
          ))}
        </Group>

        <Group gap="xs">
          <Text size="xs" c="dimmed" ff="'Space Mono', monospace">Process:</Text>
          {(['all', 'washed', 'natural', 'honey', 'anaerobic'] as const).map(p => (
            <Badge
              key={p}
              size="sm"
              variant={processFilter === p ? 'filled' : 'outline'}
              color={p === 'all' ? 'gray' : PROCESS_COLORS[p]}
              tt="capitalize"
              style={{ cursor: 'pointer' }}
              onClick={() => setProcessFilter(p)}
              leftSection={
                p !== 'all' ? (
                  <Box
                    w={6} h={6}
                    bg={processFilter === p ? 'white' : PROCESS_COLORS[p]}
                    style={{ borderRadius: '50%' }}
                  />
                ) : undefined
              }
            >
              {p}
            </Badge>
          ))}
        </Group>

        {state.loading && state.lots.length === 0 ? (
          <Stack gap="xs">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} height={96} radius="md" />
            ))}
          </Stack>
        ) : filtered.length === 0 ? (
          <Card withBorder p="xl">
            <Center>
              <Stack align="center">
                <IconRadar2 size={40} color="var(--mantine-color-dimmed)" opacity={0.4} />
                <Text size="sm" c="dimmed">No lots found</Text>
                <Badge
                  variant="outline"
                  color="forest-green"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setNewLotOpened(true)}
                >
                  Create your first lot
                </Badge>
              </Stack>
            </Center>
          </Card>
        ) : (
          <Stack gap="xs">
            {filtered.map(lot => {
              const statusConf = STATUS_CONFIG[lot.status];
              const StatusIcon = statusConf.icon;

              return (
                <Card
                  key={lot.id}
                  withBorder
                  padding="md"
                  style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = 'var(--mantine-shadow-md)';
                    e.currentTarget.style.borderColor = 'var(--mantine-color-forest-green-3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = '';
                    e.currentTarget.style.borderColor = '';
                  }}
                  onClick={() => navigate(`/zones/${lot.id}`)}
                >
                  <Group justify="space-between" align="flex-start" wrap="nowrap">
                    <Box style={{ flex: 1, minWidth: 0 }}>
                      <Group gap="xs" mb={6}>
                        <Box
                          w={10} h={10}
                          bg={PROCESS_COLORS[lot.processType] ?? 'gray'}
                          style={{ borderRadius: '50%', flexShrink: 0 }}
                        />
                        <Text size="sm" fw={600} truncate>{lot.name}</Text>
                        {lot.coffeeVariety && (
                          <Text size="xs" c="dimmed">— {lot.coffeeVariety}</Text>
                        )}
                        <Badge size="xs" variant="outline" tt="capitalize" ff="'Space Mono', monospace" ml="auto">
                          {lot.processType}
                        </Badge>
                      </Group>
                      <Group gap="md">
                        <Group gap={4}>
                          <StatusIcon size={14} color={`var(--mantine-color-${statusConf.color}-6)`} />
                          <Text size="xs" c={`${statusConf.color}.6`} fw={500}>{statusConf.label}</Text>
                        </Group>
                        <Group gap={4}>
                          <IconClock size={12} color="var(--mantine-color-dimmed)" />
                          <Text size="xs" c="dimmed" ff="'Space Mono', monospace">
                            {new Date(lot.startedAt).toLocaleDateString()}
                          </Text>
                        </Group>
                        {lot.processingStage && (
                          <Badge size="xs" variant="light" tt="capitalize">
                            {lot.processingStage.replace(/_/g, ' ')}
                          </Badge>
                        )}
                      </Group>
                    </Box>

                    <Group gap="lg" align="flex-end" style={{ flexShrink: 0 }}>
                      <Box ta="right">
                        <Text fz={9} c="dimmed" ff="'Space Mono', monospace">pH</Text>
                        <Text size="sm" fw={700} ff="'Space Mono', monospace">
                          {lot.latestPh?.toFixed(2) ?? '—'}
                        </Text>
                      </Box>
                      <Box ta="right">
                        <Text fz={9} c="dimmed" ff="'Space Mono', monospace">°C</Text>
                        <Text size="sm" fw={700} ff="'Space Mono', monospace">
                          {lot.latestTemp?.toFixed(1) ?? '—'}
                        </Text>
                      </Box>
                      {lot.badLossKg != null && lot.badLossKg > 0 ? (
                        <Box ta="right" miw={50}>
                          <Text fz={9} c="red.6" ff="'Space Mono', monospace">bad loss</Text>
                          <Text size="sm" fw={800} c="red.6" ff="'Space Mono', monospace">
                            {lot.badLossKg.toFixed(1)} kg
                          </Text>
                        </Box>
                      ) : lot.latestWeight != null && lot.initialWeightKg != null && lot.latestWeight > 0 ? (
                        <Box ta="right" miw={50}>
                          <Text fz={9} c="forest-green.6" ff="'Space Mono', monospace">on track</Text>
                          <Text size="sm" fw={600} c="dimmed" ff="'Space Mono', monospace">
                            {lot.latestWeight.toFixed(1)} kg
                          </Text>
                        </Box>
                      ) : null}
                    </Group>
                  </Group>
                </Card>
              );
            })}
          </Stack>
        )}
      </Stack>

      <LotCreationWizard
        opened={newLotOpened || state.demo.openNewBatch}
        onClose={() => { if (!state.demo.active) setNewLotOpened(false); }}
        onCreated={(lotId) => navigate(`/zones/${lotId}`)}
      />
    </Box>
  );
}
