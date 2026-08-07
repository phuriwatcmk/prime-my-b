// ─── New Batch Page — modern page version ─────────────────────
// Shares visual language with NewBatchModal: gradient header, card picker.

import {
  Card, Text, Group, Stack, Box, TextInput, Textarea, Select,
  NumberInput, Button, Divider, Paper, ThemeIcon, SimpleGrid, Badge,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { zodResolver } from 'mantine-form-zod-resolver';
import { z } from 'zod';
import { IconArrowLeft, IconArrowRight, IconCheck, IconLeaf } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { dispatch } from '../state/store';
import { createEffects, type Effects } from '../effects';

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

export function NewBatchPage() {
  const navigate = useNavigate();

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
      navigate(`/batches/${batch.id}`);
    }
  };

  return (
    <Box p={{ base: 'md', md: 'xl' }} maw={640} mx="auto">
      <Stack gap="lg">
        {/* Back + header */}
        <Group gap="sm">
          <Paper withBorder p={8} radius="md" style={{ cursor: 'pointer', background: '#fff' }} onClick={() => navigate('/batches')}>
            <IconArrowLeft size={16} />
          </Paper>
          <Text size="sm" c="dimmed" style={{ cursor: 'pointer' }} onClick={() => navigate('/batches')}>
            กลับไปรายการแบตช์
          </Text>
        </Group>

        {/* Gradient header card */}
        <Paper radius="xl" p="lg" style={{ background: 'linear-gradient(135deg, #1e3d2f 0%, #2d5a3d 50%, #cba65a 100%)', color: '#fff', overflow: 'hidden' }}>
          <Group gap="sm" mb="sm">
            <ThemeIcon size={40} radius="xl" variant="white" color="forest-green">
              <IconLeaf size={20} />
            </ThemeIcon>
            <Box>
              <Text fw={800} size="xl" lh={1} c="white" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                สร้างแบตช์ใหม่
              </Text>
              <Text size="sm" c="white" style={{ opacity: 0.85 }} lh={1} mt={4}>
                ตั้งชื่อ เลือกวิธีหมัก แล้วเริ่มได้เลย — เราพาทำทีละขั้น
              </Text>
            </Box>
          </Group>
          <Group gap={6} mt="md">
            <Box w={24} h={6} bg="white" style={{ borderRadius: 999 }} />
            <Box w={6} h={6} bg="white" style={{ borderRadius: '50%', opacity: 0.5 }} />
            <Box w={6} h={6} bg="white" style={{ borderRadius: '50%', opacity: 0.35 }} />
            <Text size="xs" c="white" ml={6} style={{ opacity: 0.7 }}>กรอกครั้งเดียวจบ</Text>
          </Group>
        </Paper>

        {/* Form Card */}
        <Card withBorder radius="xl" padding="lg" style={{ background: '#fff', boxShadow: '0 8px 32px rgba(30,61,47,0.08)' }}>
          <form onSubmit={form.onSubmit(onSubmit)}>
            <Stack gap="md">
              <TextInput
                label="ชื่อแบตช์ *"
                description="ตั้งชื่อให้จำง่าย เช่น บ้านแม่จัน #12 — Washed"
                placeholder="เช่น CM80 Washed Typica Lot 1"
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
              <Box style={{ display: 'none' }}>
                <Select data={[]} key={form.key('processType')} {...form.getInputProps('processType')} />
              </Box>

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
                <Button
                  variant="light"
                  color="gray"
                  radius="xl"
                  size="md"
                  onClick={() => navigate('/batches')}
                >
                  ยกเลิก
                </Button>
                <Button
                  type="submit"
                  radius="xl"
                  size="md"
                  variant="gradient"
                  gradient={{ from: 'forest-green', to: 'forest-green.8', deg: 135 }}
                  rightSection={<IconArrowRight size={16} />}
                >
                  เริ่มหมักเลย
                </Button>
              </Group>
              <Text size="xs" c="dimmed" ta="center">
                กด “เริ่มหมักเลย” แล้วเราจะพาไปหน้าแบตช์พร้อมคำแนะนำทีละขั้น
              </Text>
            </Stack>
          </form>
        </Card>
      </Stack>
    </Box>
  );
}
