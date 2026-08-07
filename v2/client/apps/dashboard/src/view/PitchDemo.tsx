// ─── Booth Demo — compact loop indicator (not subtitle) ───────
// Small, corner-anchored, never covers main content.
// Shows loop status + step, with pulsing dot and thin progress.

import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Paper, Group, Text, Button, ThemeIcon, Box, Badge } from '@mantine/core';
import { IconPlayerStopFilled, IconRepeat } from '@tabler/icons-react';
import { useStore, dispatch } from '../state/store';

export function PitchDemo() {
  const demo = useStore().demo;
  const navigate = useNavigate();
  const runId = useRef(0);
  const navRef = useRef(navigate);
  navRef.current = navigate;

  useEffect(() => {
    if (!demo.active) return;
    const go = (path: string) => navRef.current(path);
    const myRun = ++runId.current;
    const alive = () => runId.current === myRun && useStore.getState().demo.active;
    const isLoop = () => useStore.getState().demo.loop;
    const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
    const setStep = (step: number, title: string, caption: string) =>
      dispatch({ type: 'demo/SET_STEP', payload: { step, title, caption } });
    const pickDemoLotId = () => {
      const lots = useStore.getState().lots;
      const active = lots.find(l => l.status === 'active');
      return (active ?? lots[0])?.id ?? null;
    };
    const VARIETIES = ['Gesha', 'Typica', 'Catuai', 'SL28'];
    const PROCESSES = ['washed', 'natural', 'honey', 'anaerobic'] as const;
    (async () => {
      let firstIteration = true;
      let varietyIdx = 0;
      while (alive()) {
        if (!firstIteration) {
          setStep(0, 'วนลูปต่อ', 'เริ่มรอบใหม่ใน 4 วินาที — สร้างล็อตใหม่แล้วทำครบจบ');
          go('/');
          dispatch({ type: 'demo/OPEN_NEW_BATCH', payload: { open: false } });
          dispatch({ type: 'demo/SET_FORM', payload: { form: { name: '', variety: '', process: 'washed' } } });
          await sleep(4000); if (!alive()) return;
          if (isLoop()) dispatch({ type: 'demo/INCREMENT_LOOP' });
        }
        firstIteration = false;
        const loopVariety = VARIETIES[varietyIdx % VARIETIES.length];
        const loopProcess = PROCESSES[varietyIdx % PROCESSES.length];
        varietyIdx += 1;
        setStep(1, 'ภาพรวมล็อต', 'ดู Lot ทั้งหมดบน Pipeline — เห็นทุกขั้นตั้งแต่รับเชอร์รี่จนเก็บ');
        go('/'); await sleep(4200); if (!alive()) return;
        setStep(2, 'สร้างล็อตใหม่', `สร้าง “${loopVariety} · ${loopProcess}” — กรอกชื่อ สายพันธุ์ กระบวนการ น้ำหนัก`);
        go('/zones'); await sleep(2000); if (!alive()) return;
        dispatch({ type: 'demo/OPEN_NEW_BATCH', payload: { open: true } });
        await sleep(1600); if (!alive()) return;
        dispatch({ type: 'demo/SET_FORM', payload: { form: { name: `${loopVariety} — Booth ${demo.loopCount}` } } });
        await sleep(600); if (!alive()) return;
        const target = loopVariety;
        for (let i = 1; i <= target.length; i++) {
          dispatch({ type: 'demo/SET_FORM', payload: { form: { variety: target.slice(0, i) } } });
          await sleep(220); if (!alive()) return;
        }
        dispatch({ type: 'demo/SET_FORM', payload: { form: { process: loopProcess } } });
        await sleep(2000); if (!alive()) return;
        dispatch({ type: 'demo/OPEN_NEW_BATCH', payload: { open: false } });
        dispatch({ type: 'demo/SET_FORM', payload: { form: { variety: '', process: 'washed' } } });
        await sleep(1200); if (!alive()) return;
        setStep(3, 'ปรับเซนเซอร์', 'ไปที่หน้าเซนเซอร์ — ปรับ pH / อุณหภูมิ / ความชื้น ให้อยู่ในเกณฑ์ดี');
        const demoLotId = pickDemoLotId();
        if (demoLotId) go(`/demo/${demoLotId}`); else go('/demo');
        await sleep(5200); if (!alive()) return;
        setStep(4, 'ตามขั้นผลิต', 'เปิดหน้า Lot Detail — ดูน้ำหนัก กราฟ และเส้นทางการผลิตแบบเป็นมิตร');
        if (demoLotId) go(`/zones/${demoLotId}`); else go('/');
        await sleep(4200); if (!alive()) return;
        document.querySelector('[data-demo-stepper]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await sleep(2600); if (!alive()) return;
        setStep(5, 'ขยับขั้น', 'ชั่งน้ำหนักแล้วกด “เสร็จขั้นนี้” — ระบบเช็คน้ำหนักเทียบเป้าและแจ้งเตือนถ้าผิดปกติ');
        await sleep(4200); if (!alive()) return;
        setStep(5, 'แจ้งเตือน', 'ถ้ามีเตือน ระบบบอกด้วยภาษาง่ายๆ: ปกติ / ควรดู / ต้องแก้');
        go('/alerts'); await sleep(3800); if (!alive()) return;
        setStep(6, 'เสร็จแล้วดูสรุป', 'ปิดล็อตแล้วดู Financials — เห็นน้ำหนักที่ได้ ผลผลิต และการเงินแบบเข้าใจง่าย');
        go('/financials'); await sleep(5200); if (!alive()) return;
        if (!isLoop()) { dispatch({ type: 'demo/STOP' }); return; }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo.active]);

  if (!demo.active) return null;

  const pct = (demo.step / demo.totalSteps) * 100;

  // Compact corner indicator + movie subtitle (non-blocking)
  return (
    <>
      <Box
        style={{
          position: 'fixed',
          top: 12, right: 12,
          zIndex: 1100,
          pointerEvents: 'auto',
        }}
      >
      <Paper
        withBorder
        shadow="md"
        radius="xl"
        px={10}
        py={6}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          background: 'rgba(255,255,255,0.96)',
          backdropFilter: 'blur(10px) saturate(1.15)',
          WebkitBackdropFilter: 'blur(10px) saturate(1.15)',
          borderColor: 'rgba(30,61,47,0.12)',
          maxWidth: 360,
        }}
      >
        {/* Pulsing dot + loop badge */}
        <ThemeIcon
          size={22}
          radius="xl"
          color="forest-green"
          variant="filled"
          style={{ flexShrink: 0, boxShadow: '0 0 0 6px rgba(16,185,129,0.14)' }}
        >
          <Box
            w={8} h={8}
            style={{
              borderRadius: '50%',
              background: 'white',
              animation: 'pitch-pulse 1.4s ease-in-out infinite',
            }}
          />
        </ThemeIcon>

        <Box style={{ minWidth: 0, flex: 1 }}>
          <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
            <Badge
              size="xs"
              variant="filled"
              color="forest-green"
              ff="'Space Mono', monospace"
              style={{ height: 16, fontSize: 9, flexShrink: 0 }}
              leftSection={<IconRepeat size={10} />}
            >
              LOOP {demo.loopCount}
            </Badge>
            <Text fz={11} fw={700} truncate lh={1} style={{ letterSpacing: '-0.01em' }}>
              {demo.title}
            </Text>
            <Text fz={10} c="dimmed" ff="'Space Mono', monospace" style={{ flexShrink: 0 }}>
              {demo.step}/{demo.totalSteps}
            </Text>
          </Group>
          <Text fz={10} c="dimmed" lh={1.3} lineClamp={1} style={{ maxWidth: 220 }}>
            {demo.caption}
          </Text>
        </Box>

        {/* Thin vertical progress + stop */}
        <Box style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <Box w={2} h={28} bg="warm-ivory.3" style={{ borderRadius: 999, overflow: 'hidden', position: 'relative' }}>
            <Box
              style={{
                position: 'absolute', left: 0, right: 0, top: 0,
                height: `${pct}%`,
                background: 'var(--mantine-color-forest-green-6)',
                borderRadius: 999,
                transition: 'height 0.4s ease',
              }}
            />
          </Box>
          <Button
            size="compact-xs"
            variant="filled"
            color="dark"
            radius="xl"
            leftSection={<IconPlayerStopFilled size={10} />}
            onClick={() => dispatch({ type: 'demo/STOP' })}
            styles={{ root: { height: 26, paddingLeft: 10, paddingRight: 10, fontSize: 11, fontWeight: 700 } }}
          >
            หยุด
          </Button>
        </Box>
      </Paper>

      <style>{`@keyframes pitch-pulse { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(0.85);opacity:0.85} }`}</style>
      </Box>

      {/* ── Movie subtitle — bottom center, explains current screen ── */}
      <Box
        style={{
          position: 'fixed',
          bottom: 20, left: '50%', transform: 'translateX(-50%)',
          zIndex: 1099,
          width: 'min(720px, calc(100vw - 32px))',
          pointerEvents: 'none',
        }}
      >
        <Box
          style={{
            background: 'rgba(12,18,14,0.42)',
            backdropFilter: 'blur(14px) saturate(1.25)',
            WebkitBackdropFilter: 'blur(14px) saturate(1.25)',
            border: '1px solid rgba(255,255,255,0.10)',
            borderRadius: 16,
            padding: '14px 22px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.12)',
            textAlign: 'center',
          }}
        >
          <Group gap={8} justify="center" mb={6} wrap="nowrap">
            <Badge
              size="sm"
              variant="filled"
              color="muted-gold"
              ff="'Space Mono', monospace"
              style={{ height: 20, fontSize: 11, flexShrink: 0, fontWeight: 700 }}
            >
              {demo.step === 0 ? 'LOOP' : `STEP ${demo.step}/${demo.totalSteps}`}
            </Badge>
            <Text
              fz={16}
              fw={900}
              c="white"
              lh={1.2}
              style={{ letterSpacing: '-0.01em', textShadow: '0 1px 12px rgba(0,0,0,0.55)' }}
            >
              {demo.title}
            </Text>
          </Group>
          <Text
            fz={16}
            c="white"
            lh={1.55}
            fw={600}
            style={{
              textShadow: '0 1px 10px rgba(0,0,0,0.55)',
              opacity: 0.98,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {demo.caption}
          </Text>
          <Box
            mt={8}
            h={2}
            bg="rgba(255,255,255,0.14)"
            style={{ borderRadius: 999, overflow: 'hidden' }}
          >
            <Box
              h="100%"
              bg="muted-gold.4"
              style={{
                width: `${pct}%`,
                borderRadius: 999,
                transition: 'width 0.5s ease',
                boxShadow: '0 0 8px rgba(203,166,90,0.6)',
              }}
            />
          </Box>
        </Box>
      </Box>
    </>
  );
}
