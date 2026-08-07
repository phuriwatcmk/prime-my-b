// ─── New Batch Modal — modern, warm, visual process picker ───
// Mantine only, large touch targets, glass reference card.

import {
  Modal, Box, Text, Stack, TextInput, Textarea, Select,
  NumberInput, Button, Divider, Group, Card, Badge, ThemeIcon, SimpleGrid, Paper,
} from '@mantine/core';
import { IconBookmark, IconSparkles, IconArrowRight, IconCheck, IconLeaf } from '@tabler/icons-react';
import { useForm } from '@mantine/form';
import { zodResolver } from 'mantine-form-zod-resolver';
import { z } from 'zod';
import { useEffect, useRef } from 'react';
import { useStore, dispatch } from '../state/store';
import { createEffects, type Effects } from '../effects';

const CONFIDENCE_COLOR: Record<'low' | 'medium' | 'high', string> = {
  low: 'gray',
  medium: 'yellow',
  high: 'forest-green',
};

const effects: Effects = createEffects(dispatch as any);

const schema = z.object({
  name: z.string().min(1, 'Batch name is required'),
  coffeeVariety: z.string().optional(),
  processType: z.enum(['washed', 'natural', 'honey', 'anaerobic']),
  targetFlavorProfile: z.string().optional(),
  ambientTemp: z.number().optional(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const PROCESS_META: Record<string, { label: string; th: string; emoji: string; color: string; desc: string }> = {
  washed:    { label: 'Washed',    th: 'ล้างน้ำ',  emoji: '💧', color: 'blue',   desc: 'ล้างเมือกในน้ำ — สะอาด สว่าง' },
  natural:   { label: 'Natural',   th: 'ตากแห้ง',  emoji: '☀️', color: 'yellow', desc: 'ตากทั้งเชอร์รี — ฟรุ้ตตี้ ไวน์' },
  honey:     { label: 'Honey',     th: 'ฮันนี่',   emoji: '🍯', color: 'orange', desc: 'เหลือเมือกบางส่วน — หวาน กลม' },
  anaerobic: { label: 'Anaerobic', th: 'ไร้อากาศ', emoji: '🫙', color: 'violet', desc: 'หมักปิดสนิท — กลิ่นเฉพาะตัว' },
};

interface NewBatchModalProps {
  opened: boolean;
  onClose: () => void;
  onCreated?: (batchId: string) => void;
}

// ─── Mock RAG — glass reference panel ─────────────────────────

function ReferencePanel({ onApplyAmbient }: { onApplyAmbient: (mid: number) => void }) {
  const ref = useStore().retrievedReference;
  if (!ref) return null;

  const sp = ref.suggestedParams;
  const ambientMid =
    sp.ambientTempMin != null && sp.ambientTempMax != null
      ? Math.round(((sp.ambientTempMin + sp.ambientTempMax) / 2) * 10) / 10
      : null;

  return (
    <Paper withBorder radius="lg" p="md" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #fefce8 100%)', borderColor: 'var(--mantine-color-forest-green-2)' }}>
      <Group justify="space-between" mb={8} wrap="nowrap">
        <Group gap="xs">
          <ThemeIcon size={28} radius="xl" variant="gradient" gradient={{ from: 'forest-green', to: 'muted-gold', deg: 135 }}>
            <IconSparkles size={14} />
          </ThemeIcon>
          <Box>
            <Text size="sm" fw={700} lh={1}>คำแนะนำจากประวัติของคุณ</Text>
            <Text size="xs" c="dimmed" lh={1}>Reference from your history</Text>
          </Box>
        </Group>
        <Badge size="sm" radius="xl" variant="light" color={CONFIDENCE_COLOR[ref.confidence]} tt="none">
          ✨ {ref.confidence}
        </Badge>
      </Group>

      <Text size="sm" lh={1.6} mb="sm" style={{ background: '#fff', borderRadius: 8, padding: '8px 10px' }}>{ref.summary}</Text>

      {ref.citations.length > 0 && (
        <Group gap={6} mb="sm" wrap="wrap">
          <Text size="xs" c="dimmed" fw={600}>อ้างอิง:</Text>
          {ref.citations.map(c => (
            <Badge
              key={c.kind + c.id}
              size="sm"
              radius="xl"
              variant="light"
              color={c.kind === 'recipe' ? 'forest-green' : 'gray'}
              leftSection={c.kind === 'recipe' ? <IconBookmark size={10} /> : undefined}
            >
              {c.label} · {c.score}%
            </Badge>
          ))}
        </Group>
      )}

      {ambientMid != null && (
        <Button
          size="xs"
          radius="xl"
          variant="gradient"
          gradient={{ from: 'forest-green', to: 'forest-green.7', deg: 135 }}
          onClick={() => onApplyAmbient(ambientMid)}
          rightSection={<IconCheck size={14} />}
        >
          ใช้ {ambientMid}°C ตามคำแนะนำ
        </Button>
      )}
    </Paper>
  );
}

// ─── Visual process picker ────────────────────────────────────

function ProcessPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Box>
      <Group gap={6} mb={8}>
        <Text size="sm" fw={600}>วิธีหมัก *</Text>
        <Text size="xs" c="dimmed">— เลือกการ์ดด้านล่าง</Text>
      </Group>
      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
        {(Object.entries(PROCESS_META) as [string, typeof PROCESS_META[string]][]).map(([key, meta]) => {
          const active = value === key;
          return (
            <Card
              key={key}
              withBorder
              radius="lg"
              padding="sm"
              onClick={() => onChange(key)}
              style={{
                cursor: 'pointer',
                background: active ? 'var(--mantine-color-forest-green-0)' : '#fff',
                borderColor: active ? 'var(--mantine-color-forest-green-5)' : 'var(--mantine-color-warm-ivory-4)',
                borderWidth: active ? 2 : 1,
                boxShadow: active ? '0 4px 16px rgba(30,61,47,0.12)' : '0 1px 6px rgba(0,0,0,0.04)',
                transform: active ? 'translateY(-1px)' : 'none',
                transition: 'all 0.18s ease',
                position: 'relative',
              }}
            >
              {active && (
                <ThemeIcon size={18} radius="xl" color="forest-green" style={{ position: 'absolute', top: 8, right: 8 }}>
                  <IconCheck size={10} />
                </ThemeIcon>
              )}
              <Text size="xl" mb={4} lh={1}>{meta.emoji}</Text>
              <Text size="sm" fw={700} lh={1}>{meta.label}</Text>
              <Text size="xs" c="dimmed" lh={1} mb={4}>{meta.th}</Text>
              <Text size="xs" c="dimmed" lh={1.4} lineClamp={2}>{meta.desc}</Text>
            </Card>
          );
        })}
      </SimpleGrid>
    </Box>
  );
}

export function NewBatchModal({ opened, onClose, onCreated }: NewBatchModalProps) {
  const form = useForm<FormData>({
    mode: 'uncontrolled',
    initialValues: {
      name: '',
      coffeeVariety: '',
      processType: 'washed',
      targetFlavorProfile: '',
      notes: '',
    },
    validate: zodResolver(schema),
  });

  const watchedProcess = form.getValues().processType;

  // ── Mock RAG: debounced retrieval as the user types ──────────
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleRetrieve = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const v = form.getValues();
      if (!v.coffeeVariety && !v.targetFlavorProfile) {
        dispatch({ type: 'recipe/RETRIEVE_CLEAR' });
        return;
      }
      effects.retrieveReferences({
        variety: v.coffeeVariety ?? '',
        processType: v.processType,
        flavorProfile: v.targetFlavorProfile || undefined,
        ambientTemp: v.ambientTemp,
      });
    }, 400);
  };

  form.watch('coffeeVariety', scheduleRetrieve);
  form.watch('processType', scheduleRetrieve);
  form.watch('targetFlavorProfile', scheduleRetrieve);
  form.watch('ambientTemp', scheduleRetrieve);

  // Clear stale reference whenever the modal is closed
  useEffect(() => {
    if (!opened) dispatch({ type: 'recipe/RETRIEVE_CLEAR' });
  }, [opened]);

  // ── Pitch Demo: mirror the scripted form values (auto-typing) ──
  const demo = useStore().demo;
  const reference = useStore().retrievedReference;

  useEffect(() => {
    if (!demo.active) return;
    form.setValues({
      name: demo.form.name,
      coffeeVariety: demo.form.variety,
      processType: demo.form.process,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo.active, demo.form.name, demo.form.variety, demo.form.process]);

  useEffect(() => {
    if (!demo.active || !demo.applyAmbient || !reference) return;
    const sp = reference.suggestedParams;
    if (sp.ambientTempMin != null && sp.ambientTempMax != null) {
      form.setFieldValue(
        'ambientTemp',
        Math.round(((sp.ambientTempMin + sp.ambientTempMax) / 2) * 10) / 10,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo.active, demo.applyAmbient, reference]);

  const onSubmit = async (values: FormData) => {
    const batch = await effects.createBatch({
      name: values.name,
      coffeeVariety: values.coffeeVariety || undefined,
      processType: values.processType,
      targetFlavorProfile: values.targetFlavorProfile || undefined,
      ambientTemp: values.ambientTemp,
      notes: values.notes || undefined,
    });

    if (batch) {
      form.reset();
      onClose();
      onCreated?.(batch.id);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      withCloseButton={!demo.active}
      closeOnClickOutside={!demo.active}
      closeOnEscape={!demo.active}
      centered
      size="lg"
      radius="xl"
      padding={0}
      styles={{
        content: { display: 'flex', flexDirection: 'column', maxHeight: '90vh', overflow: 'hidden' },
        body: { flex: 1, overflowY: 'auto', padding: 0 },
        header: { display: 'none' },
      }}
    >
      {/* ── Modern gradient header — sticky so form scrolls beneath ── */}
      <Box p="lg" style={{ background: 'linear-gradient(135deg, #1e3d2f 0%, #2d5a3d 50%, #cba65a 100%)', color: '#fff', position: 'sticky', top: 0, zIndex: 1 }}>
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Group gap="sm">
            <ThemeIcon size={40} radius="xl" variant="white" color="forest-green">
              <IconLeaf size={20} />
            </ThemeIcon>
            <Box>
              <Text fw={800} size="lg" lh={1} c="white" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                สร้างแบตช์ใหม่
              </Text>
              <Text size="xs" c="white" style={{ opacity: 0.85 }} lh={1} mt={4}>
                New Batch — ตั้งชื่อ เลือกวิธีหมัก แล้วเริ่มได้เลย
              </Text>
            </Box>
          </Group>
          {!demo.active && (
            <Text size="xs" c="white" style={{ opacity: 0.6, cursor: 'pointer' }} onClick={onClose}>✕</Text>
          )}
        </Group>

        {/* step dots */}
        <Group gap={6} mt="md">
          <Box w={24} h={6} bg="white" style={{ borderRadius: 999, opacity: 1 }} />
          <Box w={6} h={6} bg="white" style={{ borderRadius: '50%', opacity: 0.5 }} />
          <Box w={6} h={6} bg="white" style={{ borderRadius: '50%', opacity: 0.35 }} />
          <Text size="xs" c="white" ml={6} style={{ opacity: 0.7 }}>ขั้นตอน 1/1 — กรอกครั้งเดียวจบ</Text>
        </Group>
      </Box>

      <Box p="lg">
        <form onSubmit={form.onSubmit(onSubmit)}>
          <Stack gap="md">
            <TextInput
              label="ชื่อแบตช์ *"
              description="ตั้งชื่อให้จำง่าย เช่น CM80 Washed Typica Lot 1"
              placeholder="เช่น บ้านแม่จัน #12 — Washed"
              radius="lg"
              size="md"
              key={form.key('name')}
              {...form.getInputProps('name')}
            />

            <TextInput
              label="พันธุ์กาแฟ"
              description="Typica, Catuai, SL28… (เว้นว่างได้)"
              placeholder="เช่น Typica"
              radius="lg"
              size="md"
              key={form.key('coffeeVariety')}
              {...form.getInputProps('coffeeVariety')}
            />

            <ProcessPicker value={watchedProcess} onChange={(v) => form.setFieldValue('processType', v as any)} />
            {/* keep hidden Select for form validation */}
            <Box style={{ display: 'none' }}>
              <Select data={[]} key={form.key('processType')} {...form.getInputProps('processType')} />
            </Box>

            <ReferencePanel onApplyAmbient={(mid) => form.setFieldValue('ambientTemp', mid)} />

            <Paper withBorder radius="lg" p="md" bg="warm-ivory.0" style={{ borderStyle: 'dashed' }}>
              <Text size="sm" fw={600} mb="sm">รายละเอียดเพิ่มเติม</Text>
              <Stack gap="sm">
                <Group grow align="flex-start">
                  <NumberInput
                    label="อุณหภูมิรอบข้าง (°C)"
                    description="ถ้ามี"
                    placeholder="25.0"
                    decimalScale={1}
                    radius="lg"
                    size="md"
                    key={form.key('ambientTemp')}
                    {...form.getInputProps('ambientTemp')}
                  />
                  <TextInput
                    label="รสที่อยากได้"
                    description="เช่น Fruity, floral"
                    placeholder="Fruity / Floral / Nutty"
                    radius="lg"
                    size="md"
                    key={form.key('targetFlavorProfile')}
                    {...form.getInputProps('targetFlavorProfile')}
                  />
                </Group>

                <Textarea
                  label="โน้ต"
                  description="บันทึกเพิ่มเติม (ไม่บังคับ)"
                  placeholder="เช่น เก็บเชอร์รีเช้า เริ่มหมัก 14:00…"
                  rows={3}
                  radius="lg"
                  size="md"
                  key={form.key('notes')}
                  {...form.getInputProps('notes')}
                />
              </Stack>
            </Paper>

            <Divider color="warm-ivory.3" />

            <Group grow>
              <Button variant="light" color="gray" radius="xl" size="md" onClick={onClose}>
                ยกเลิก
              </Button>
              <Button type="submit" radius="xl" size="md" variant="gradient" gradient={{ from: 'forest-green', to: 'forest-green.8', deg: 135 }} rightSection={<IconArrowRight size={16} />}>
                เริ่มหมักเลย
              </Button>
            </Group>
            <Text size="xs" c="dimmed" ta="center" lh={1.4}>
              กด “เริ่มหมักเลย” แล้วเราจะพาไปหน้าแบตช์พร้อมคำแนะนำทีละขั้น
            </Text>
          </Stack>
        </form>
      </Box>
    </Modal>
  );
}
