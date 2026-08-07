// ─── Batch List Page ──────────────────────────────────────────
// Friendly batch list for non-tech: big filters, plain language, playful cards.

import { useState } from 'react';
import {
  Card, Text, Group, Badge, Stack, Box, Center, Skeleton, Button, Paper,
} from '@mantine/core';
import {
  IconPlus, IconFlask, IconCircleCheck,
  IconPlayerPause, IconAlertCircle, IconSearch, IconLeaf, IconClock,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { NewBatchModal } from './NewBatchModal';
import { useStore } from '../state/store';
import type { BatchStatus, ProcessType } from '../state/Model';

// ─── Process Meta — friendly ──────────────────────────────────
const PROCESS_META: Record<string, { label: string; th: string; emoji: string; color: string }> = {
  washed:    { label: 'Washed',    th: 'ล้างน้ำ',  emoji: '💧', color: 'blue' },
  natural:   { label: 'Natural',   th: 'ตากแห้ง',  emoji: '☀️', color: 'yellow' },
  honey:     { label: 'Honey',     th: 'ฮันนี่',   emoji: '🍯', color: 'orange' },
  anaerobic: { label: 'Anaerobic', th: 'ไร้อากาศ', emoji: '🫙', color: 'violet' },
};

const PROCESS_COLORS: Record<string, string> = {
  washed: 'blue',
  natural: 'yellow',
  honey: 'orange',
  anaerobic: 'violet',
};

// ─── Status Config — plain Thai + emoji ────────────────────────
const STATUS_CONFIG: Record<BatchStatus, { label: string; th: string; emoji: string; color: string; icon: React.ElementType }> = {
  active:    { label: 'กำลังหมัก', th: 'Active',    emoji: '🌱', color: 'green',  icon: IconLeaf },
  completed: { label: 'เสร็จแล้ว',  th: 'Completed', emoji: '✅', color: 'gray',   icon: IconCircleCheck },
  paused:    { label: 'พักไว้',     th: 'Paused',    emoji: '⏸️', color: 'yellow', icon: IconPlayerPause },
  failed:    { label: 'มีปัญหา',   th: 'Failed',    emoji: '⚠️', color: 'red',    icon: IconAlertCircle },
};

const ALL_STATUS: (BatchStatus | 'all')[] = ['all', 'active', 'completed', 'paused', 'failed'];
const ALL_PROCESS: (ProcessType | 'all')[] = ['all', 'washed', 'natural', 'honey', 'anaerobic'];

export function BatchListPage() {
  const state = useStore();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<BatchStatus | 'all'>('all');
  const [processFilter, setProcessFilter] = useState<ProcessType | 'all'>('all');
  const [newBatchOpened, setNewBatchOpened] = useState(false);

  const filtered = state.batches.filter(b => {
    if (statusFilter !== 'all' && b.status !== statusFilter) return false;
    if (processFilter !== 'all' && b.processType !== processFilter) return false;
    return true;
  });

  const statusCounts: Record<string, number> = {
    all: state.batches.length,
    active: state.batches.filter(b => b.status === 'active').length,
    completed: state.batches.filter(b => b.status === 'completed').length,
    paused: state.batches.filter(b => b.status === 'paused').length,
    failed: state.batches.filter(b => b.status === 'failed').length,
  };

  return (
    <Box p={{ base: 'md', md: 'xl' }} maw={1000} mx="auto">
      <Stack gap="lg">
        {/* Header — warm */}
        <Paper radius="lg" p="lg" withBorder style={{ background: '#ffffff' }}>
          <Group justify="space-between" align="flex-start" wrap="wrap">
            <Box>
              <Group gap={8} mb={4}>
                <Text size="lg">🫘</Text>
                <Text size="xl" fw={800} style={{ fontFamily: "'Montserrat', sans-serif" }}>
                  แบตช์ของฉัน
                </Text>
                <Badge size="sm" variant="light" color="forest-green" radius="xl">{state.batches.length} ทั้งหมด</Badge>
              </Group>
              <Text size="sm" c="dimmed" lh={1.5}>
                เลือกแบตช์เพื่อดูคำแนะนำทีละขั้น — <Text component="span" c="forest-green.7" fw={600}>แตะการ์ดเพื่อดูรายละเอียด</Text>
              </Text>
            </Box>
            <Button
              size="md"
              radius="xl"
              color="forest-green"
              leftSection={<IconPlus size={16} />}
              onClick={() => setNewBatchOpened(true)}
              style={{ boxShadow: '0 4px 12px rgba(30,61,47,0.18)' }}
            >
              สร้างแบตช์ใหม่
            </Button>
          </Group>
        </Paper>

        {/* Status Filter — big playful pills */}
        <Box>
          <Group gap={6} mb={8}>
            <IconSearch size={14} color="var(--mantine-color-dimmed)" />
            <Text size="xs" fw={600} c="dimmed">กรองตามสถานะ</Text>
          </Group>
          <Group gap={8} bg="warm-ivory.2" p={6} style={{ borderRadius: 999, width: 'fit-content', flexWrap: 'wrap' }}>
            {ALL_STATUS.map(s => {
              const isActive = statusFilter === s;
              const cfg = s === 'all' ? null : STATUS_CONFIG[s];
              return (
                <Box
                  key={s}
                  px="md" py={8}
                  bg={isActive ? 'white' : 'transparent'}
                  style={{
                    borderRadius: 999,
                    cursor: 'pointer',
                    boxShadow: isActive ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
                    transition: 'all 0.15s ease',
                    border: isActive ? '1px solid var(--mantine-color-warm-ivory-4)' : '1px solid transparent',
                    display: 'flex', alignItems: 'center', gap: 6,
                  }}
                  onClick={() => setStatusFilter(s)}
                >
                  <Text size="xs">{cfg?.emoji ?? '📋'}</Text>
                  <Text
                    size="sm"
                    fw={isActive ? 700 : 500}
                    c={isActive ? 'forest-green.9' : 'dimmed'}
                  >
                    {s === 'all' ? `ทั้งหมด (${statusCounts.all})` : `${cfg?.label} (${statusCounts[s]})`}
                  </Text>
                </Box>
              );
            })}
          </Group>
        </Box>

        {/* Process Filter — emoji pills */}
        <Group gap={8} wrap="wrap">
          <Text size="xs" c="dimmed" fw={600}>วิธีหมัก:</Text>
          {ALL_PROCESS.map(p => {
            const meta = p === 'all' ? null : PROCESS_META[p];
            const active = processFilter === p;
            return (
              <Badge
                key={p}
                size="lg"
                radius="xl"
                variant={active ? 'filled' : 'light'}
                color={p === 'all' ? 'gray' : PROCESS_COLORS[p]}
                style={{ cursor: 'pointer', textTransform: 'none', padding: '0 12px', height: 32 }}
                onClick={() => setProcessFilter(p)}
                leftSection={meta ? <Text size="xs">{meta.emoji}</Text> : undefined}
              >
                {p === 'all' ? 'ทั้งหมด' : `${meta?.label} · ${meta?.th}`}
              </Badge>
            );
          })}
        </Group>

        {/* Batch List */}
        {state.loading && state.batches.length === 0 ? (
          <Stack gap="sm">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} height={96} radius="lg" />
            ))}
          </Stack>
        ) : filtered.length === 0 ? (
          <Card withBorder p="xl" radius="lg" style={{ background: '#fff', borderStyle: 'dashed' }}>
            <Center>
              <Stack align="center" gap="sm">
                <Box w={64} h={64} bg="warm-ivory.2" style={{ borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>🔍</Box>
                <Text size="sm" fw={600}>ไม่เจอแบตช์ที่ตรงกับตัวกรอง</Text>
                <Text size="xs" c="dimmed" ta="center" maw={320} lh={1.5}>
                  ลองเปลี่ยนตัวกรอง หรือสร้างแบตช์ใหม่ได้เลย — เราจะพาทำทีละขั้น
                </Text>
                <Group gap={8}>
                  <Button size="xs" variant="light" radius="xl" color="gray" onClick={() => { setStatusFilter('all'); setProcessFilter('all'); }}>
                    ล้างตัวกรอง
                  </Button>
                  <Button size="xs" radius="xl" color="forest-green" leftSection={<IconPlus size={14} />} onClick={() => setNewBatchOpened(true)}>
                    สร้างแบตช์ใหม่
                  </Button>
                </Group>
              </Stack>
            </Center>
          </Card>
        ) : (
          <Stack gap="sm">
            {filtered.map(batch => {
              const statusConf = STATUS_CONFIG[batch.status];
              const StatusIcon = statusConf.icon;
              const meta = PROCESS_META[batch.processType] ?? { label: batch.processType, th: '', emoji: '☕', color: 'gray' };

              return (
                <Card
                  key={batch.id}
                  withBorder
                  padding="md"
                  radius="lg"
                  style={{ cursor: 'pointer', transition: 'all 0.2s ease', background: '#ffffff' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(30,61,47,0.10)';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = '';
                    e.currentTarget.style.transform = 'none';
                  }}
                  onClick={() => navigate(`/batches/${batch.id}`)}
                >
                  <Group justify="space-between" align="flex-start" wrap="nowrap">
                    <Box style={{ flex: 1, minWidth: 0 }}>
                      <Group gap="xs" mb={6} wrap="wrap">
                        <Box
                          w={28} h={28}
                          bg={`${meta.color}.1`}
                          style={{ borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}
                        >
                          {meta.emoji}
                        </Box>
                        <Text size="sm" fw={700} truncate>{batch.name}</Text>
                        {batch.coffeeVariety && (
                          <Text size="xs" c="dimmed">· {batch.coffeeVariety}</Text>
                        )}
                        <Badge size="sm" variant="light" color={meta.color} radius="xl" tt="none">
                          {meta.label} · {meta.th}
                        </Badge>
                      </Group>
                      <Group gap="md" wrap="wrap">
                        <Group gap={4}>
                          <StatusIcon size={14} color={`var(--mantine-color-${statusConf.color}-6)`} />
                          <Text size="xs" c={`${statusConf.color}.6`} fw={600}>{statusConf.emoji} {statusConf.label}</Text>
                        </Group>
                        <Group gap={4}>
                          <IconClock size={12} color="var(--mantine-color-dimmed)" />
                          <Text size="xs" c="dimmed">
                            {new Date(batch.startedAt).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}
                          </Text>
                        </Group>
                        {batch.currentStage && (
                          <Badge size="xs" variant="dot" color="forest-green" tt="none">{batch.currentStage}</Badge>
                        )}
                      </Group>
                    </Box>

                    <Group gap="md" align="flex-end" style={{ flexShrink: 0 }}>
                      <Box ta="right">
                        <Text fz={10} c="dimmed" lh={1}>กรด pH</Text>
                        <Text size="sm" fw={700}>
                          {batch.latestPh?.toFixed(2) ?? '—'}
                        </Text>
                      </Box>
                      <Box ta="right">
                        <Text fz={10} c="dimmed" lh={1}>อุณหภูมิ</Text>
                        <Text size="sm" fw={700}>
                          {batch.latestTemp != null ? `${batch.latestTemp.toFixed(1)}°` : '—'}
                        </Text>
                      </Box>
                      {(() => {
                        const actual = batch.actualCuppingScore != null && batch.actualCuppingScore > 0 ? batch.actualCuppingScore : null;
                        const predicted = batch.predictedScore != null && batch.predictedScore > 0 ? batch.predictedScore : null;
                        const display = actual ?? predicted;
                        if (display == null) return null;
                        return (
                          <Paper bg={actual ? 'muted-gold.0' : 'gray.0'} p="xs" radius="md" withBorder style={{ borderColor: actual ? 'var(--mantine-color-muted-gold-2)' : undefined, textAlign: 'center', minWidth: 56 }}>
                            <Text fz={10} c={actual ? 'muted-gold.7' : 'dimmed'} fw={600}>{actual != null ? 'คะแนนจริง' : 'คาดการณ์'}</Text>
                            <Text size="md" fw={800} c={actual != null ? 'muted-gold.7' : 'dimmed'}>
                              {display.toFixed(1)}
                            </Text>
                          </Paper>
                        );
                      })()}
                    </Group>
                  </Group>
                </Card>
              );
            })}
          </Stack>
        )}
      </Stack>

      <NewBatchModal
        opened={newBatchOpened || state.demo.openNewBatch}
        onClose={() => { if (!state.demo.active) setNewBatchOpened(false); }}
        onCreated={(batchId) => navigate(`/batches/${batchId}`)}
      />
    </Box>
  );
}
