// ─── Loss Events Page ─────────────────────────────────────────
import { Card, Text, Stack, Box, Badge, Table } from '@mantine/core';
import { useStore } from '../state/store';
import type { LossCategory } from '../state/Model';

const CATEGORY_COLORS: Record<LossCategory, string> = {
  mold: 'yellow', over_ferment: 'violet', under_dry: 'orange',
  case_hardening: 'red', re_wetting: 'blue', insect: 'grape',
  OTA_risk: 'red', cherry_souring: 'yellow', physical_damage: 'gray',
  other: 'gray',
};

export function LossEventsPage() {
  const state = useStore();

  const rows = state.lossEvents.map(ev => (
    <Table.Tr key={ev.id}>
      <Table.Td>
        <Text size="xs" ff="'Space Mono', monospace">
          {new Date(ev.created).toLocaleDateString()}
        </Text>
      </Table.Td>
      <Table.Td>
        <Text size="xs" c="dimmed">{ev.batch.slice(0, 8)}...</Text>
      </Table.Td>
      <Table.Td>
        <Badge size="xs" variant="outline" tt="capitalize">
          {ev.processingStage.replace(/_/g, ' ')}
        </Badge>
      </Table.Td>
      <Table.Td>
        <Badge size="xs" color={CATEGORY_COLORS[ev.lossCategory] ?? 'gray'} variant="light">
          {(ev.lossCategory ?? 'other').replace(/_/g, ' ')}
        </Badge>
      </Table.Td>
      <Table.Td>
        <Text size="xs" fw={600} ff="'Space Mono', monospace" c="red.6">
          {ev.weightLostKg.toFixed(1)} kg
        </Text>
      </Table.Td>
      <Table.Td>
        <Text size="xs" fw={600} ff="'Space Mono', monospace" c={ev.valueLost > 0 ? 'red.6' : 'dimmed'}>
          ${ev.valueLost.toFixed(2)}
        </Text>
      </Table.Td>
      <Table.Td>
        <Badge size="xs" color={ev.prevented ? 'green' : 'red'} variant="filled">
          {ev.prevented ? 'Prevented' : 'Lost'}
        </Badge>
      </Table.Td>
    </Table.Tr>
  ));

  return (
    <Box p="xl" maw={1100} mx="auto">
      <Stack gap="lg">
        <Box>
          <Text size="xl" fw={800} lh={1.2}>Loss Events</Text>
          <Text size="xs" c="dimmed" ff="'Space Mono', monospace" mt={2}>
            Tracked loss incidents across all monitoring zones
          </Text>
        </Box>

        <Card withBorder>
          {state.lossEvents.length === 0 ? (
            <Text size="sm" c="dimmed" ta="center" py="xl">
              No loss events recorded yet. Events are auto-created when Red-tier alerts fire.
            </Text>
          ) : (
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Date</Table.Th>
                  <Table.Th>Zone</Table.Th>
                  <Table.Th>Stage</Table.Th>
                  <Table.Th>Category</Table.Th>
                  <Table.Th>Lost (kg)</Table.Th>
                  <Table.Th>Value ($)</Table.Th>
                  <Table.Th>Status</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>{rows}</Table.Tbody>
            </Table>
          )}
        </Card>
      </Stack>
    </Box>
  );
}
