// ─── Alert detail row — warm, playful, plain Thai ─────────

import { Box, Text, Group, Badge, Button, Paper } from '@mantine/core';
import { IconChecks } from '@tabler/icons-react';
import type { AlertRecord } from '@prime-my-brain/store';
import type { AlertSeverity } from '../state/Model';
import { AlertBatchLink } from './AlertBatchLink';

const SEVERITY_META: Record<AlertSeverity, { emoji: string; th: string; color: string; border: string }> = {
  critical: { emoji: '🚨', th: 'วิกฤต', color: 'red', border: 'red.5' },
  high:     { emoji: '⚠️', th: 'สูง',  color: 'orange', border: 'orange.5' },
  medium:   { emoji: '💡', th: 'ปานกลาง', color: 'yellow', border: 'yellow.5' },
  low:      { emoji: 'ℹ️', th: 'เล็กน้อย', color: 'blue', border: 'blue.5' },
};

interface AlertDetailCardProps {
  alert: AlertRecord;
  showAck?: boolean;
  showBatchLink?: boolean;
  onAck?: () => void;
}

export function AlertDetailCard({
  alert,
  showAck = false,
  showBatchLink = false,
  onAck,
}: AlertDetailCardProps) {
  const severity = alert.severity as AlertSeverity;
  const meta = SEVERITY_META[severity] ?? { emoji: '🔔', th: severity, color: 'gray', border: 'gray.5' };
  const acknowledged = alert.resolved;
  const ackedAt = alert.resolvedAt
    ? new Date(alert.resolvedAt).toLocaleString('th-TH', {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      })
    : null;

  return (
    <Paper
      withBorder
      p="md"
      radius="lg"
      style={{
        backgroundColor: '#ffffff',
        borderLeft: acknowledged
          ? '4px solid var(--mantine-color-gray-3)'
          : `4px solid var(--mantine-color-${meta.border})`,
        boxShadow: acknowledged ? 'none' : '0 2px 12px rgba(0,0,0,0.04)',
        opacity: acknowledged ? 0.85 : 1,
      }}
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="md">
        <Box style={{ flex: 1 }}>
          <Group gap="xs" mb={6} wrap="wrap">
            <Box
              w={28} h={28}
              bg={acknowledged ? 'gray.1' : `${meta.color}.1`}
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}
            >
              {acknowledged ? '✅' : meta.emoji}
            </Box>
            <Badge
              size="sm"
              variant={acknowledged ? 'light' : 'filled'}
              color={acknowledged ? 'gray' : meta.color}
              radius="xl"
              tt="none"
            >
              {meta.emoji} {meta.th} · {severity}
            </Badge>
            {acknowledged ? (
              <Badge
                size="sm"
                variant="light"
                color="green"
                radius="xl"
                leftSection={<IconChecks size={12} />}
              >
                รับทราบแล้ว{ackedAt ? ` · ${ackedAt}` : ''}
              </Badge>
            ) : (
              <Badge size="sm" variant="dot" color="red" radius="xl">
                ต้องดูเลย
              </Badge>
            )}
            <Text fz={11} c="dimmed" ml="auto">
              {new Date(alert.created).toLocaleString('th-TH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </Text>
          </Group>
          <Text size="xs" fw={600} c="dimmed" tt="capitalize" mb={4}>
            {(alert.type as string || '').replace(/_/g, ' ')}
          </Text>
          <Text size="sm" lh={1.6} c={acknowledged ? 'dimmed' : undefined} style={{ background: acknowledged ? undefined : 'var(--mantine-color-warm-ivory-0)', borderRadius: 8, padding: acknowledged ? 0 : '6px 8px' }}>
            {alert.message}
          </Text>
          {showBatchLink && <Box mt={6}><AlertBatchLink batchId={alert.batch} /></Box>}
          {!acknowledged && (
            <Text size="xs" c="dimmed" mt={6} lh={1.4}>
              💡 <Text component="span" size="xs" c="forest-green.7" fw={600}>แตะ “รับทราบ”</Text> เมื่อจัดการแล้ว — เราจะเก็บไว้เป็นประวัติให้
            </Text>
          )}
        </Box>
        {showAck && !acknowledged && onAck && (
          <Button
            size="sm"
            radius="xl"
            color="forest-green"
            leftSection={<IconChecks size={16} />}
            onClick={onAck}
            style={{ flexShrink: 0, minHeight: 36 }}
          >
            รับทราบ
          </Button>
        )}
      </Group>
    </Paper>
  );
}
