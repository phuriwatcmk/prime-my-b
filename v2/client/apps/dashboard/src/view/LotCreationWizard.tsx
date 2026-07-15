// ─── Lot Creation Wizard ──────────────────────────────────────
// 3-step modal: Identity → Process Setup → Sensor Phase.
// Creates a new lot in PocketBase via effects.

import {
  Modal, Box, Text, Stack, TextInput, NumberInput, Select,
  Button, Group, Divider, Stepper, Checkbox, Badge,
  Card, ThemeIcon,
} from '@mantine/core';
import {
  IconChevronRight, IconChevronLeft, IconCheck,
  IconSeeding, IconWeight,
} from '@tabler/icons-react';
import { useState, useEffect } from 'react';
import { useStore, dispatch } from '../state/store';
import { createEffects, type Effects } from '../effects';
import {
  type ProcessType, type ProcessingStage, type MonitoringPhase,
  ALL_STAGES, STAGE_LABELS, DEFAULT_ENABLED_STAGES,
} from '../state/Model';

const effects: Effects = createEffects(dispatch as any);

const PROCESS_DESCRIPTIONS: Record<string, string> = {
  washed: 'Pulped, mucilage fermented off in water tanks. Clean, bright cup.',
  natural: 'Whole cherry dried on raised beds. Fruity, wine-like, complex.',
  honey: 'Pulped but not washed — mucilage left to dry. Sweet, balanced.',
  anaerobic: 'Sealed tank fermentation. Distinctive, experimental flavors.',
};

const PROCESS_COLORS: Record<string, string> = {
  washed: 'blue',
  natural: 'yellow',
  honey: 'orange',
  anaerobic: 'violet',
};

interface LotCreationWizardProps {
  opened: boolean;
  onClose: () => void;
  onCreated?: (lotId: string) => void;
}

export function LotCreationWizard({ opened, onClose, onCreated }: LotCreationWizardProps) {
  const demo = useStore().demo;
  const [step, setStep] = useState(0);

  // Step 1 — Identity
  const [name, setName] = useState('');
  const [coffeeVariety, setCoffeeVariety] = useState('');
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().split('T')[0]);

  // Step 2 — Process
  const [processType, setProcessType] = useState<ProcessType>('washed');
  const [enabledStages, setEnabledStages] = useState<ProcessingStage[]>([...DEFAULT_ENABLED_STAGES.washed]);
  const [initialWeightKg, setInitialWeightKg] = useState<number | ''>('');
  const [pricePerKg, setPricePerKg] = useState<number | ''>('');

  // Step 3 — Monitoring
  const [monitoringPhases, setMonitoringPhases] = useState<MonitoringPhase>(1);
  const [submitting, setSubmitting] = useState(false);

  // Reset when modal opens
  useEffect(() => {
    if (opened) {
      setStep(0);
      setName('');
      setCoffeeVariety('');
      setHarvestDate(new Date().toISOString().split('T')[0]);
      setProcessType('washed');
      setEnabledStages([...DEFAULT_ENABLED_STAGES.washed]);
      setInitialWeightKg('');
      setPricePerKg('');
      setMonitoringPhases(1);
      setSubmitting(false);
    }
  }, [opened]);

  // Update enabled stages when process type changes
  const handleProcessChange = (value: string | null) => {
    const pt = (value ?? 'washed') as ProcessType;
    setProcessType(pt);
    setEnabledStages([...DEFAULT_ENABLED_STAGES[pt]]);
  };

  const toggleStage = (stage: ProcessingStage) => {
    setEnabledStages(prev =>
      prev.includes(stage)
        ? prev.filter(s => s !== stage)
        : [...prev, stage]
    );
  };

  // Pre-checks for each step
  const canGoNext = (s: number): boolean => {
    switch (s) {
      case 0: return name.trim().length > 0;
      case 1: return enabledStages.length > 0 && initialWeightKg !== '' && Number(initialWeightKg) > 0;
      case 2: return true;
      default: return false;
    }
  };

  // Expected yield preview
  const expectedYieldPreview = (): number => {
    if (initialWeightKg === '' || Number(initialWeightKg) <= 0) return 0;
    const ratio = processType === 'natural' ? 0.15 : processType === 'honey' ? 0.15 : 0.16;
    return Math.round(Number(initialWeightKg) * ratio * 10) / 10;
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);

    const lot = await effects.createLot({
      name: name.trim(),
      coffeeVariety: coffeeVariety.trim() || undefined,
      processType,
      enabledStages,
      initialWeightKg: Number(initialWeightKg) || undefined,
      pricePerKg: Number(pricePerKg) || undefined,
      monitoringPhases,
      harvestDate: harvestDate || undefined,
    });

    setSubmitting(false);

    if (lot) {
      onClose();
      onCreated?.(lot.id);
    }
  };

  const expectedYield = expectedYieldPreview();

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      withCloseButton={!demo.active}
      closeOnClickOutside={!demo.active}
      closeOnEscape={!demo.active}
      title={
        <Box>
          <Text size="lg" fw={800}>New Lot</Text>
          <Text size="xs" c="dimmed" ff="'Space Mono', monospace">
            Set up a coffee lot for process tracking
          </Text>
        </Box>
      }
      size="lg"
      centered
    >
      <Stepper active={step} onStepClick={setStep} allowNextStepsSelect={false} mb="lg">
        <Stepper.Step label="Identity" description="Name & variety" />
        <Stepper.Step label="Process" description="Method & weight" />
        <Stepper.Step label="Sensors" description="Monitoring phase" />
      </Stepper>

      {/* ─── Step 0: Identity ─── */}
      {step === 0 && (
        <Stack gap="md">
          <TextInput
            label="Lot Name *"
            placeholder="e.g. CM80 Washed Typica Lot 1"
            value={name}
            onChange={e => setName(e.currentTarget.value)}
            data-autofocus
          />

          <TextInput
            label="Coffee Variety"
            placeholder="e.g. Typica, Catuai, SL28, Chiang Mai 80"
            value={coffeeVariety}
            onChange={e => setCoffeeVariety(e.currentTarget.value)}
          />

          <TextInput
            label="Harvest Date"
            type="date"
            value={harvestDate}
            onChange={e => setHarvestDate(e.currentTarget.value)}
          />

          <Group grow mt="lg">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button
              onClick={() => setStep(1)}
              disabled={!canGoNext(0)}
              bg="forest-green.6"
              rightSection={<IconChevronRight size={16} />}
            >
              Next: Process
            </Button>
          </Group>
        </Stack>
      )}

      {/* ─── Step 1: Process Setup ─── */}
      {step === 1 && (
        <Stack gap="md">
          <Select
            label="Process Method *"
            data={[
              { value: 'washed', label: 'Washed (Wet)' },
              { value: 'natural', label: 'Natural (Dry)' },
              { value: 'honey', label: 'Honey (Pulped Natural)' },
              { value: 'anaerobic', label: 'Anaerobic' },
            ]}
            value={processType}
            onChange={handleProcessChange}
          />
          <Text size="xs" c="dimmed" mt={-8}>
            {PROCESS_DESCRIPTIONS[processType]}
          </Text>

          {/* Stage checklist */}
          <Box>
            <Text size="sm" fw={600} mb="xs">Processing Stages</Text>
            <Text size="xs" c="dimmed" mb="sm">
              Check the stages this lot will go through. Defaults are based on your process method — adjust for your setup.
            </Text>
            <Stack gap={4}>
              {ALL_STAGES.map(stage => {
                const enabled = enabledStages.includes(stage);
                return (
                  <Checkbox
                    key={stage}
                    label={STAGE_LABELS[stage]}
                    checked={enabled}
                    onChange={() => toggleStage(stage)}
                    size="sm"
                  />
                );
              })}
            </Stack>
          </Box>

          <Divider />

          <Group grow>
            <NumberInput
              label="Initial Weight (kg) *"
              description="Fresh cherry weight"
              placeholder="e.g. 100"
              value={initialWeightKg}
              onChange={v => setInitialWeightKg(v === '' || v == null ? '' : Number(v))}
              min={0}
              decimalScale={1}
              leftSection={<IconWeight size={16} />}
            />
            <NumberInput
              label="Price per kg"
              description="Green bean price ($)"
              placeholder="e.g. 4.50"
              value={pricePerKg}
              onChange={v => setPricePerKg(v === '' || v == null ? '' : Number(v))}
              min={0}
              decimalScale={2}
              prefix="$"
            />
          </Group>

          {expectedYield > 0 && (
            <Card withBorder bg="forest-green.0" padding="sm">
              <Group gap="xs">
                <ThemeIcon size="sm" variant="light" color="forest-green">
                  <IconSeeding size={12} />
                </ThemeIcon>
                <Text size="xs" c="forest-green.8">
                  Expected yield: ~{expectedYield} kg green bean ({processType} process)
                </Text>
              </Group>
            </Card>
          )}

          <Group grow mt="lg">
            <Button variant="outline" onClick={() => setStep(0)} leftSection={<IconChevronLeft size={16} />}>
              Back
            </Button>
            <Button
              onClick={() => setStep(2)}
              disabled={!canGoNext(1)}
              bg="forest-green.6"
              rightSection={<IconChevronRight size={16} />}
            >
              Next: Sensors
            </Button>
          </Group>
        </Stack>
      )}

      {/* ─── Step 2: Sensor Phase ─── */}
      {step === 2 && (
        <Stack gap="md">
          <Select
            label="Monitoring Phase *"
            description="Which IoT sensor kit is deployed?"
            data={[
              { value: '1', label: 'Phase 1 — Core ($35-68): Drying + Fermentation + Cherry Reception' },
              { value: '2', label: 'Phase 2 — +Storage ($6-18): Warehouse temp/RH monitoring' },
              { value: '3', label: 'Phase 3 — +Mechanical ($20-40): Depulper/huller vibration' },
            ]}
            value={String(monitoringPhases)}
            onChange={v => setMonitoringPhases(Number(v) as MonitoringPhase)}
          />

          <Card withBorder bg="warm-ivory.1" padding="md">
            <Stack gap="xs">
              <Text size="xs" fw={600} c="dimmed" tt="uppercase" lts="0.06em">
                Lot Summary
              </Text>
              <Group gap="xs">
                <Badge size="sm" variant="filled" color={PROCESS_COLORS[processType]}>{processType}</Badge>
                <Badge size="sm" variant="light">{enabledStages.length} stages</Badge>
                <Badge size="sm" variant="light">Phase {monitoringPhases}</Badge>
              </Group>
              <Group gap="xl" mt="xs">
                <Box>
                  <Text fz={10} c="dimmed" ff="'Space Mono', monospace">NAME</Text>
                  <Text size="sm" fw={600}>{name || '—'}</Text>
                </Box>
                <Box>
                  <Text fz={10} c="dimmed" ff="'Space Mono', monospace">VARIETY</Text>
                  <Text size="sm" fw={600}>{coffeeVariety || '—'}</Text>
                </Box>
                <Box>
                  <Text fz={10} c="dimmed" ff="'Space Mono', monospace">START WEIGHT</Text>
                  <Text size="sm" fw={600}>{initialWeightKg ? `${initialWeightKg} kg` : '—'}</Text>
                </Box>
                <Box>
                  <Text fz={10} c="dimmed" ff="'Space Mono', monospace">EXP. YIELD</Text>
                  <Text size="sm" fw={600}>{expectedYield > 0 ? `~${expectedYield} kg` : '—'}</Text>
                </Box>
              </Group>
              <Text size="xs" c="dimmed" mt="xs" fs="italic">
                Stages: {enabledStages.map(s => STAGE_LABELS[s]).join(' → ')}
              </Text>
            </Stack>
          </Card>

          <Group grow mt="lg">
            <Button variant="outline" onClick={() => setStep(1)} leftSection={<IconChevronLeft size={16} />}>
              Back
            </Button>
            <Button
              onClick={handleSubmit}
              loading={submitting}
              disabled={!canGoNext(2)}
              bg="forest-green.6"
              rightSection={<IconCheck size={16} />}
            >
              Create Lot
            </Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}
