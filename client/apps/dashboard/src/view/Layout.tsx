// ─── Layout — Sidebar + Main Content ──────────────────────────
// Warm, playful, large touch targets for non-tech users.

import { useEffect, useRef, useState } from 'react';
import {
  AppShell, NavLink, Group, Text, ActionIcon, Box, Badge, Divider, Loader, Paper, Button,
} from '@mantine/core';
import {
  IconDashboard, IconFlask, IconBell, IconMenu2, IconX, IconGauge, IconBookmark,
  IconPlayerPlayFilled, IconLeaf,
} from '@tabler/icons-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useStore, dispatch } from '../state/store';
import { createEffects, type Effects } from '../effects';
import { PitchDemo } from './PitchDemo';

const effects: Effects = createEffects(dispatch as any);

const NAV_ITEMS = [
  { href: '/', label: 'หน้าหลัก', sub: 'Dashboard', icon: IconDashboard, emoji: '🏠' },
  { href: '/batches', label: 'แบตช์', sub: 'Batches', icon: IconFlask, emoji: '🫘' },
  { href: '/alerts', label: 'แจ้งเตือน', sub: 'Alerts', icon: IconBell, emoji: '🔔' },
  { href: '/recipes', label: 'สูตร', sub: 'Recipes', icon: IconBookmark, emoji: '📖' },
  { href: '/demo', label: 'สาธิตเซ็นเซอร์', sub: 'Sensor Demo', icon: IconGauge, emoji: '🧪' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const state = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const initialized = useRef(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      effects.initialize();
    }
  }, []);

  const unackAlerts = state.summary?.unacknowledgedAlerts ?? state.alerts.filter(a => !a.resolved).length;

  return (
    <AppShell
      header={{ height: 0 }}
      navbar={{
        width: 240,
        breakpoint: 'md',
        collapsed: { mobile: !mobileNavOpen },
      }}
      padding={0}
    >
      {/* ─── Sidebar ─── */}
      <AppShell.Navbar bg="warm-ivory.0" style={{ borderRight: '1px solid var(--mantine-color-warm-ivory-4)', display: 'flex', flexDirection: 'column' }}>
        {/* Logo / Brand — warmer */}
        <Box p="md" pb="sm">
          <Group gap="sm">
            <Box
              w={36} h={36}
              bg="forest-green.6"
              style={{ borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(30,61,47,0.2)' }}
            >
              <IconLeaf size={20} color="white" />
            </Box>
            <Box>
              <Text size="sm" fw={800} tt="uppercase" lts="0.06em" c="forest-green.7" lh={1}>
                Harvest
              </Text>
              <Text fz={11} fw={700} tt="uppercase" lts="0.06em" c="muted-gold.7" lh={1}>
                Lanna Plus
              </Text>
              <Text fz={10} c="dimmed" mt={2} lh={1}>
                ☕ Fermentation Copilot
              </Text>
            </Box>
          </Group>
        </Box>

        <Divider color="warm-ivory.4" />

        {/* Navigation — large friendly targets */}
        <Box p="sm" pt="md" style={{ flex: 1 }}>
          <Text size="xs" fw={600} c="dimmed" tt="uppercase" lts="0.08em" mb={8} ml={8}>
            เมนู · Menu
          </Text>
          {NAV_ITEMS.map(({ href, label, sub, icon: Icon, emoji }) => {
            const active = href === '/'
              ? location.pathname === '/'
              : href === '/demo'
                ? location.pathname.startsWith('/demo')
                : location.pathname.startsWith(href);
            const alertBadge = label === 'แจ้งเตือน' && unackAlerts > 0 ? unackAlerts : null;

            return (
              <Box
                key={href}
                onClick={() => {
                  navigate(href);
                  setMobileNavOpen(false);
                }}
                style={{
                  borderRadius: 12,
                  marginBottom: 4,
                  padding: '10px 12px',
                  cursor: 'pointer',
                  background: active ? 'var(--mantine-color-forest-green-6)' : 'transparent',
                  color: active ? 'white' : undefined,
                  transition: 'all 0.15s ease',
                  minHeight: 44,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  boxShadow: active ? '0 4px 12px rgba(30,61,47,0.18)' : 'none',
                }}
                onMouseEnter={(e) => {
                  if (!active) e.currentTarget.style.background = 'var(--mantine-color-warm-ivory-2)';
                }}
                onMouseLeave={(e) => {
                  if (!active) e.currentTarget.style.background = 'transparent';
                }}
              >
                <Box
                  w={32} h={32}
                  bg={active ? 'white' : 'warm-ivory.2'}
                  style={{ borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                >
                  <Text size="sm" style={{ lineHeight: 1 }}>{emoji}</Text>
                </Box>
                <Box style={{ flex: 1, minWidth: 0 }}>
                  <Group gap={6} wrap="nowrap">
                    <Text size="sm" fw={active ? 700 : 600} c={active ? 'white' : undefined} lh={1}>
                      {label}
                    </Text>
                    {alertBadge != null && (
                      <Badge
                        size="sm" color="red" variant="filled"
                        circle
                        styles={{ root: { minWidth: 20, height: 20, padding: 0, border: '2px solid white' } }}
                      >
                        {alertBadge > 9 ? '9+' : alertBadge}
                      </Badge>
                    )}
                  </Group>
                  <Text size="xs" c={active ? 'white' : 'dimmed'} lh={1} style={{ opacity: active ? 0.85 : 0.7 }}>
                    {sub}
                  </Text>
                </Box>
                <Icon size={16} stroke={1.8} color={active ? 'white' : 'var(--mantine-color-dimmed)'} style={{ opacity: active ? 1 : 0.5 }} />
              </Box>
            );
          })}

          <Divider color="warm-ivory.4" my="md" />

          <Box
            onClick={() => {
              setMobileNavOpen(false);
              dispatch({ type: state.demo.active ? 'demo/STOP' : 'demo/START' });
            }}
            style={{
              borderRadius: 12,
              padding: '12px',
              cursor: 'pointer',
              background: state.demo.active ? 'var(--mantine-color-muted-gold-1)' : 'var(--mantine-color-warm-ivory.1)',
              border: `1px dashed ${state.demo.active ? 'var(--mantine-color-muted-gold-4)' : 'var(--mantine-color-warm-ivory-4)'}`,
              transition: 'all 0.15s ease',
              minHeight: 44,
            }}
          >
            <Group gap={10} wrap="nowrap">
              <Box w={32} h={32} bg={state.demo.active ? 'muted-gold.6' : 'warm-ivory.3'} style={{ borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <IconPlayerPlayFilled size={14} color={state.demo.active ? 'white' : 'var(--mantine-color-dimmed)'} />
              </Box>
              <Box style={{ flex: 1 }}>
                <Text size="sm" fw={700} c={state.demo.active ? 'muted-gold.7' : undefined}>Pitch Demo</Text>
                <Text size="xs" c="dimmed" lh={1}>{state.demo.active ? 'กำลังเล่น...' : 'แตะเพื่อดูเรื่องราว'}</Text>
              </Box>
              {state.demo.active && <Loader size="xs" color="muted-gold" />}
            </Group>
          </Box>
        </Box>

        {/* Help footer */}
        <Box p="sm" style={{ borderTop: '1px solid var(--mantine-color-warm-ivory-4)', background: 'var(--mantine-color-warm-ivory.1)' }}>
          <Paper p="sm" radius="md" withBorder style={{ background: '#fff', borderStyle: 'dashed' }}>
            <Group gap={8} mb={4}>
              <Text size="sm">💡</Text>
              <Text size="xs" fw={700}>ต้องการความช่วยเหลือ?</Text>
            </Group>
            <Text size="xs" c="dimmed" lh={1.5}>
              แตะเมนูไหนก็ได้ เรามีคำอธิบายเป็นภาษาไทยง่ายๆ ให้
            </Text>
          </Paper>
        </Box>
      </AppShell.Navbar>

      {/* ─── Mobile Header — larger, friendlier ── */}
      <Box
        hiddenFrom="md"
        p="sm"
        style={{
          borderBottom: '1px solid var(--mantine-color-warm-ivory-4)',
          background: 'var(--mantine-color-warm-ivory-0)',
          position: 'sticky',
          top: 0,
          zIndex: 100,
        }}
      >
        <Group justify="space-between">
          <Group gap="sm">
            <ActionIcon
              variant="light" color="forest-green" size="lg" radius="md"
              onClick={() => setMobileNavOpen(v => !v)}
            >
              {mobileNavOpen ? <IconX size={20} /> : <IconMenu2 size={20} />}
            </ActionIcon>
            <Box>
              <Text size="sm" fw={800} lh={1}>Fermentation Copilot</Text>
              <Text size="xs" c="dimmed" lh={1}>Harvest Lanna Plus</Text>
            </Box>
          </Group>
          <Group gap={6}>
            {unackAlerts > 0 && (
              <Badge size="sm" color="red" variant="filled" circle>{unackAlerts}</Badge>
            )}
            {state.loading && <Loader size="xs" />}
          </Group>
        </Group>
      </Box>

      {/* ─── Main Content — coffee farm image background (Option A) ─── */}
      <AppShell.Main
        style={{
          minHeight: '100vh',
          // Warm ivory wash over farm photo — keeps text readable while giving farm feel
          backgroundImage:
            "linear-gradient(rgba(245,243,237,0.88), rgba(245,243,237,0.92)), url('/coffee-farm.jpg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center 35%',
          backgroundAttachment: 'fixed',
          backgroundRepeat: 'no-repeat',
        }}
      >
        {children}
      </AppShell.Main>

      {/* Pitch Demo controller + narration overlay */}
      <PitchDemo />
    </AppShell>
  );
}
