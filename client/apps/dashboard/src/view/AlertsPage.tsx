// ─── Alerts Page — friendly, playful, Thai ────────────────

import { useState } from 'react';
import {
  Card, Text, Group, Badge, Stack, Box, Center, Skeleton, Paper, Button,
} from '@mantine/core';
import { IconBell } from '@tabler/icons-react';
import { useStore, dispatch } from '../state/store';
import { createEffects, type Effects } from '../effects';
import type { AlertSeverity } from '../state/Model';
import { AlertGuidelineButton } from './AlertGuidelineModal';
import { AlertDetailCard } from './AlertDetailCard';

const effects: Effects = createEffects(dispatch as any);

const SEVERITY_META: Record<string, { emoji: string; th: string }> = {
  all:      { emoji: '📋', th: 'ทั้งหมด' },
  critical: { emoji: '🚨', th: 'วิกฤต' },
  high:     { emoji: '⚠️', th: 'สูง' },
  medium:   { emoji: '💡', th: 'ปานกลาง' },
  low:      { emoji: 'ℹ️', th: 'เล็กน้อย' },
};

export function AlertsPage() {
  const state = useStore();
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | 'all'>('all');
  const [hideAcked, setHideAcked] = useState(false);

  const filtered = state.alerts
    .filter(a => {
      if (hideAcked && a.resolved) return false;
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
      return new Date(b.created).getTime() - new Date(a.created).getTime();
    });

  const unackCount = state.alerts.filter(a => !a.resolved).length;

  return (
    <Box p={{ base: 'md', md: 'xl' }} maw={800} mx="auto">
      <Stack gap="lg">
        {/* Header — warm */}
        <Paper radius="lg" p="lg" withBorder style={{ background: '#ffffff' }}>
          <Group gap="sm" mb={4}>
            <Text size="lg">🔔</Text>
            <Text size="xl" fw={800} style={{ fontFamily: "'Montserrat', sans-serif" }}>แจ้งเตือน</Text>
            <Text size="sm" c="dimmed">· Alerts</Text>
            <AlertGuidelineButton />
            {unackCount > 0 && (
              <Badge size="lg" color="red" variant="filled" radius="xl" style={{ minHeight: 24 }}>
                {unackCount} ต้องดู
              </Badge>
            )}
            {unackCount === 0 && state.alerts.length > 0 && (
              <Badge size="sm" color="green" variant="light" radius="xl">✨ ทั้งหมดเรียบร้อย</Badge>
            )}
          </Group>
          <Text size="sm" c="dimmed" lh={1.5}>
            รายการที่ต้องดูจะอยู่บนสุด — แตะ <Text component="span" fw={600} c="forest-green.7">“รับทราบ”</Text> เมื่อจัดการแล้ว ประวัติจะยังอยู่ให้ดูย้อนหลังได้
          </Text>
        </Paper>

        {/* Filters — big pill */}
        <Stack gap="sm">
          <Group gap={4} bg="warm-ivory.2" p={6} style={{ borderRadius: 999, width: 'fit-content', flexWrap: 'wrap' }}>
            {(['all', 'critical', 'high', 'medium', 'low'] as const).map(s => {
              const m = SEVERITY_META[s];
              const active = severityFilter === s;
              return (
                <Box
                  key={s}
                  px="md" py={8}
                  bg={active ? 'white' : 'transparent'}
                  style={{
                    borderRadius: 999,
                    cursor: 'pointer',
                    boxShadow: active ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
                    transition: 'all 0.15s ease',
                    border: active ? '1px solid var(--mantine-color-warm-ivory-4)' : '1px solid transparent',
                    display: 'flex', alignItems: 'center', gap: 6,
                  }}
                  onClick={() => setSeverityFilter(s)}
                >
                  <Text size="xs">{m.emoji}</Text>
                  <Text
                    size="sm"
                    fw={active ? 700 : 500}
                    c={active ? 'forest-green.9' : 'dimmed'}
                  >
                    {m.th}
                  </Text>
                  <Text size="xs" c="dimmed" style={{ opacity: 0.7 }}>· {s}</Text>
                </Box>
              );
            })}
          </Group>

          <Group gap={8}>
            <Button
              size="xs"
              radius="xl"
              variant={hideAcked ? 'filled' : 'outline'}
              color={hideAcked ? 'gray' : 'forest-green'}
              onClick={() => setHideAcked(v => !v)}
            >
              {hideAcked ? '👁️ กำลังซ่อนที่รับทราบแล้ว' : '🙈 ซ่อนที่รับทราบแล้ว'}
            </Button>
            {hideAcked && (
              <Button size="xs" variant="subtle" radius="xl" color="gray" onClick={() => setHideAcked(false)}>
                เลิกซ่อน
              </Button>
            )}
          </Group>
        </Stack>

        {/* Alert List */}
        {state.loading && state.alerts.length === 0 ? (
          <Stack gap="sm">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} height={96} radius="lg" />
            ))}
          </Stack>
        ) : filtered.length === 0 ? (
          <Card withBorder p="xl" radius="lg" style={{ background: '#fff', borderStyle: 'dashed' }}>
            <Center>
              <Stack align="center" gap="sm">
                <Box w={64} h={64} bg={state.alerts.length === 0 ? 'forest-green.0' : 'warm-ivory.2'} style={{ borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>
                  {state.alerts.length === 0 ? '✨' : '🔍'}
                </Box>
                <Text size="sm" fw={600} ta="center">
                  {state.alerts.length === 0 ? 'ยังไม่มีแจ้งเตือนเลย — เยี่ยมมาก!' : 'ไม่เจอแจ้งเตือนที่ตรงกับตัวกรอง'}
                </Text>
                <Text size="xs" c="dimmed" ta="center" maw={340} lh={1.5}>
                  {state.alerts.length === 0 ? 'เมื่อเซ็นเซอร์พบอะไรผิดปกติ เราจะบอกเป็นภาษาง่ายๆ ตรงนี้' : 'ลองเปลี่ยนระดับความรุนแรง หรือเลิกซ่อนที่รับทราบแล้ว'}
                </Text>
              </Stack>
            </Center>
          </Card>
        ) : (
          <Stack gap="sm">
            {filtered.map(alert => (
              <AlertDetailCard
                key={alert.id}
                alert={alert}
                showAck
                showBatchLink
                onAck={() => effects.resolveAlert(alert.id)}
              />
            ))}
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
