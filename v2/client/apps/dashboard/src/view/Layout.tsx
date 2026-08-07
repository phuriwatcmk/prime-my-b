// ─── Layout — Production Grade AppShell ───────────────────────
// Sidebar + sticky header + main with subtle paper texture.
// Production cues: grouped nav, search, live dot, breadcrumb, user capsule.

import { useEffect, useRef, useState } from 'react';
import {
  AppShell, NavLink, Group, Text, ActionIcon, Box, Badge, Divider, Loader,
  TextInput, Avatar, Indicator, Tooltip, UnstyledButton, Stack, ScrollArea, Card, Button,
} from '@mantine/core';
import {
  IconShieldCheck, IconBell, IconMenu2, IconX, IconGauge,
  IconReport, IconCoin, IconSearch, IconChevronRight,
  IconLayoutKanban, IconRadar2, IconSparkles, IconCircleDot,
  IconSettings, IconHelp, IconPlayerPlayFilled, IconPlayerStopFilled, IconRepeat,
} from '@tabler/icons-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useStore, dispatch } from '../state/store';
import { createEffects, type Effects } from '../effects';

const effects: Effects = createEffects(dispatch as any);

// ── Nav model with sections ──────────────────────────────────
const NAV_SECTIONS: Array<{
  title: string;
  items: Array<{ href: string; label: string; icon: React.ElementType; badge?: string }>;
}> = [
  {
    title: 'Operations',
    items: [
      { href: '/', label: 'Process Tracker', icon: IconLayoutKanban },
      { href: '/zones', label: 'Monitor Lots', icon: IconRadar2 },
      { href: '/alerts', label: 'Alerts', icon: IconBell },
      { href: '/events', label: 'Loss Events', icon: IconReport },
    ],
  },
  {
    title: 'Analytics',
    items: [
      { href: '/financials', label: 'Financials', icon: IconCoin },
    ],
  },
  {
    title: 'Tools',
    items: [
      { href: '/demo', label: 'Sensor Demo', icon: IconGauge },
    ],
  },
];

const BREADCRUMB_LABELS: Record<string, string> = {
  '/': 'Process Tracker',
  '/zones': 'Monitor Lots',
  '/alerts': 'Alerts',
  '/events': 'Loss Events',
  '/financials': 'Financials',
  '/demo': 'Sensor Demo',
};

function getBreadcrumb(pathname: string): string[] {
  if (pathname === '/') return ['Operations', 'Process Tracker'];
  const seg = '/' + pathname.split('/').filter(Boolean)[0];
  const label = BREADCRUMB_LABELS[seg] ?? 'Detail';
  // detail pages: /zones/:id
  if (pathname.startsWith('/zones/') && pathname.split('/').length > 2) {
    return ['Operations', 'Monitor Lots', 'Lot Detail'];
  }
  // find section title
  const section = NAV_SECTIONS.find(s => s.items.some(i => i.href === seg))?.title ?? 'App';
  return [section, label];
}

function isActive(href: string, pathname: string): boolean {
  if (href === '/') return pathname === '/';
  if (href === '/demo') return pathname.startsWith('/demo');
  if (href === '/zones') return pathname === '/zones' || pathname.startsWith('/zones/');
  return pathname === href || pathname.startsWith(href + '/');
}

export function Layout({ children }: { children: React.ReactNode }) {
  const state = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const initialized = useRef(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      effects.initialize();
    }
  }, []);

  const unackAlerts = state.summary?.unacknowledgedAlerts ?? state.alerts.filter(a => !a.resolved).length;
  const activeLots = state.lots.filter(l => l.status === 'active').length;
  const breadcrumb = getBreadcrumb(location.pathname);

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{
        width: 268,
        breakpoint: 'md',
        collapsed: { mobile: !mobileNavOpen },
      }}
      padding={0}
    >
      {/* ─── Sticky Header ─── */}
      <AppShell.Header
        style={{
          borderBottom: '1px solid var(--mantine-color-warm-ivory-3)',
          background: 'rgba(254,253,251,0.92)',
          backdropFilter: 'blur(12px) saturate(1.2)',
          WebkitBackdropFilter: 'blur(12px) saturate(1.2)',
        }}
      >
        <Group h={56} px="md" justify="space-between" wrap="nowrap" gap="md">
          {/* Left: mobile toggle + breadcrumb */}
          <Group gap="sm" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
            <ActionIcon
              hiddenFrom="md"
              variant="subtle"
              color="forest-green"
              size="lg"
              radius="md"
              onClick={() => setMobileNavOpen(v => !v)}
              aria-label="Toggle navigation"
            >
              {mobileNavOpen ? <IconX size={20} /> : <IconMenu2 size={20} />}
            </ActionIcon>

            {/* Desktop brand micro */}
            <Box visibleFrom="md" style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <Box
                w={32} h={32}
                style={{
                  borderRadius: 9,
                  background: 'linear-gradient(135deg, #1e3d2f 0%, #387750 55%, #cba65a 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 2px 8px rgba(30,61,47,0.2)',
                  flexShrink: 0,
                }}
              >
                <IconShieldCheck size={16} color="white" stroke={2} />
              </Box>
              <Box style={{ minWidth: 0 }} visibleFrom="lg">
                <Text size="xs" fw={800} tt="uppercase" lts="0.06em" c="forest-green.7" lh={1}>
                  Harvest Lanna
                </Text>
                <Text fz={9} c="dimmed" ff="'Space Mono', monospace" lh={1}>Loss Monitor</Text>
              </Box>
              <Divider orientation="vertical" color="warm-ivory.3" visibleFrom="lg" />
            </Box>

            {/* Breadcrumb */}
            <Group gap={4} wrap="nowrap" style={{ minWidth: 0 }} visibleFrom="sm">
              {breadcrumb.map((crumb, i) => (
                <Group key={crumb} gap={4} wrap="nowrap">
                  {i > 0 && <IconChevronRight size={12} color="var(--mantine-color-dimmed)" style={{ flexShrink: 0 }} />}
                  <Text
                    size="sm"
                    fw={i === breadcrumb.length - 1 ? 700 : 400}
                    c={i === breadcrumb.length - 1 ? 'forest-green.8' : 'dimmed'}
                    ff={i === breadcrumb.length - 1 ? "'Montserrat', sans-serif" : undefined}
                    truncate
                    style={{ maxWidth: 140 }}
                  >
                    {crumb}
                  </Text>
                </Group>
              ))}
            </Group>

            {state.loading && <Loader size="xs" ml="xs" visibleFrom="md" />}
          </Group>

          {/* Center: search — desktop only */}
          <Box visibleFrom="md" style={{ flex: '0 1 360px', maxWidth: 360 }} mx="md">
            <TextInput
              placeholder="Search lots, stages, alerts…"
              leftSection={<IconSearch size={14} color={searchFocused ? 'var(--mantine-color-forest-green-5)' : 'var(--mantine-color-dimmed)'} />}
              size="sm"
              radius="md"
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              onKeyDown={(e) => {
                if (e.key === '/' && (e.metaKey || e.ctrlKey)) e.preventDefault();
              }}
              rightSectionWidth={42}
              rightSection={
                <Badge size="xs" variant="light" color="gray" ff="'Space Mono', monospace" style={{ opacity: 0.7 }}>
                  /
                </Badge>
              }
              styles={{
                input: {
                  background: searchFocused ? '#ffffff' : 'var(--mantine-color-warm-ivory-1)',
                  borderColor: searchFocused ? 'var(--mantine-color-forest-green-3)' : 'var(--mantine-color-warm-ivory-3)',
                  boxShadow: searchFocused ? '0 0 0 3px rgba(30,61,47,0.08)' : 'none',
                  fontSize: 13,
                },
              }}
            />
          </Box>

          {/* Right: actions + user */}
          <Group gap={6} wrap="nowrap" style={{ flexShrink: 0 }}>
            <Tooltip label="Help & docs">
              <ActionIcon variant="subtle" color="gray" radius="md" size="lg" visibleFrom="sm">
                <IconHelp size={18} />
              </ActionIcon>
            </Tooltip>

            <Tooltip label={unackAlerts > 0 ? `${unackAlerts} unacknowledged alerts` : 'No new alerts'}>
              <Indicator
                inline
                size={8}
                offset={4}
                position="top-end"
                color="red"
                withBorder
                disabled={unackAlerts === 0}
                processing={unackAlerts > 0}
              >
                <ActionIcon
                  variant="subtle"
                  color={unackAlerts > 0 ? 'red' : 'gray'}
                  radius="md"
                  size="lg"
                  onClick={() => navigate('/alerts')}
                >
                  <IconBell size={18} />
                </ActionIcon>
              </Indicator>
            </Tooltip>

            <Divider orientation="vertical" visibleFrom="sm" />

            {/* Live status capsule */}
            <Box
              visibleFrom="sm"
              px={10} py={5}
              style={{
                borderRadius: 999,
                background: 'var(--mantine-color-forest-green-0)',
                border: '1px solid var(--mantine-color-forest-green-2)',
                display: 'flex', alignItems: 'center', gap: 6,
              }}
            >
              <IconCircleDot size={10} color="var(--mantine-color-forest-green-6)" style={{ animation: 'pulse 2s infinite' }} />
              <Text fz={10} fw={700} ff="'Space Mono', monospace" tt="uppercase" c="forest-green.7" lts="0.04em">
                {activeLots} live
              </Text>
            </Box>

            {/* User */}
            <UnstyledButton
              visibleFrom="sm"
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '4px 6px 4px 4px', borderRadius: 999,
                border: '1px solid var(--mantine-color-warm-ivory-3)',
                background: '#fff',
              }}
            >
              <Avatar size={28} radius="xl" color="forest-green" variant="filled">
                HL
              </Avatar>
              <Box ta="left" style={{ lineHeight: 1.1 }} visibleFrom="lg">
                <Text size="xs" fw={600} lh={1}>Ops — Doi Chaang</Text>
                <Text fz={9} c="dimmed" ff="'Space Mono', monospace">admin</Text>
              </Box>
            </UnstyledButton>
          </Group>
        </Group>
      </AppShell.Header>

      {/* ─── Sidebar ─── */}
      <AppShell.Navbar
        style={{
          borderRight: '1px solid var(--mantine-color-warm-ivory-3)',
          background: '#fefdfb',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Brand block */}
        <Box
          p="md"
          style={{
            borderBottom: '1px solid var(--mantine-color-warm-ivory-3)',
            background: 'linear-gradient(180deg, #fefdfb 0%, #faf8f4 100%)',
            flexShrink: 0,
          }}
        >
          <Group gap="sm" wrap="nowrap" mb={6}>
            <Box
              w={36} h={36}
              style={{
                borderRadius: 11,
                background: 'linear-gradient(135deg, #1e3d2f 0%, #2d5a44 45%, #cba65a 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(30,61,47,0.18), 0 1px 3px rgba(0,0,0,0.08)',
                flexShrink: 0,
              }}
            >
              <IconShieldCheck size={18} color="white" stroke={2} />
            </Box>
            <Box style={{ minWidth: 0, flex: 1 }}>
              <Group gap={4} align="center">
                <Text size="sm" fw={800} tt="uppercase" lts="0.06em" c="forest-green.7" lh={1}>
                  Harvest
                </Text>
                <Badge size="xs" variant="filled" color="muted-gold" ff="'Space Mono', monospace" fz={8} style={{ height: 16 }}>
                  PLUS
                </Badge>
              </Group>
              <Text size="xs" fw={700} c="espresso-brown.6" lh={1} mt={1}>Lanna</Text>
              <Text fz={9} c="dimmed" ff="'Space Mono', monospace" mt={2} lh={1}>
                Loss Reduction Monitor
              </Text>
            </Box>
          </Group>
          <Group gap={6} mt="xs">
            <Box w={6} h={6} bg="forest-green.5" style={{ borderRadius: '50%', boxShadow: '0 0 0 4px rgba(56,119,80,0.12)' }} />
            <Text fz={10} c="forest-green.6" ff="'Space Mono', monospace" fw={600}>Season 2025/26</Text>
            <Text fz={10} c="dimmed">·</Text>
            <Text fz={10} c="dimmed" ff="'Space Mono', monospace">{state.lots.length} lots</Text>
          </Group>
        </Box>

        {/* Nav — scrollable */}
        <ScrollArea style={{ flex: 1 }} type="auto" offsetScrollbars>
          <Stack gap="lg" p="sm" pt="md">
            {NAV_SECTIONS.map(section => (
              <Box key={section.title}>
                <Text
                  fz={10} fw={700} tt="uppercase" lts="0.08em" c="warm-ivory.7"
                  ff="'Space Mono', monospace"
                  mb={6} px={8}
                >
                  {section.title}
                </Text>
                <Stack gap={2}>
                  {section.items.map(({ href, label, icon: Icon }) => {
                    const active = isActive(href, location.pathname);
                    const alertBadge = label === 'Alerts' && unackAlerts > 0 ? unackAlerts : null;
                    const lotBadge = label === 'Monitor Lots' && activeLots > 0 ? activeLots : null;
                    return (
                      <NavLink
                        key={href}
                        label={
                          <Group gap="xs" wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
                            <Text size="sm" fw={active ? 600 : 450} truncate style={{ flex: 1 }}>
                              {label}
                            </Text>
                            {alertBadge != null && (
                              <Badge
                                size="xs" color="red" variant="filled" circle
                                styles={{ root: { minWidth: 20, height: 20, padding: 0, fontWeight: 700 } }}
                              >
                                {alertBadge > 9 ? '9+' : alertBadge}
                              </Badge>
                            )}
                            {lotBadge != null && !alertBadge && (
                              <Text fz={10} ff="'Space Mono', monospace" c="dimmed" fw={600}>
                                {lotBadge}
                              </Text>
                            )}
                          </Group>
                        }
                        leftSection={
                          <Box
                            w={30} h={30}
                            style={{
                              borderRadius: 8,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              background: active ? 'var(--mantine-color-forest-green-6)' : 'var(--mantine-color-warm-ivory-2)',
                              color: active ? 'white' : 'var(--mantine-color-forest-green-7)',
                              transition: 'all 0.16s ease',
                              flexShrink: 0,
                            }}
                          >
                            <Icon size={16} stroke={active ? 2 : 1.6} />
                          </Box>
                        }
                        active={active}
                        variant="subtle"
                        onClick={() => {
                          navigate(href);
                          setMobileNavOpen(false);
                        }}
                        styles={{
                          root: {
                            borderRadius: 10,
                            padding: '6px 8px',
                            background: active ? 'var(--mantine-color-forest-green-0)' : 'transparent',
                            borderLeft: active ? '3px solid var(--mantine-color-forest-green-6)' : '3px solid transparent',
                            marginLeft: active ? -3 : 0,
                            paddingLeft: active ? 5 : 8,
                            ':hover': {
                              background: active ? 'var(--mantine-color-forest-green-0)' : 'var(--mantine-color-warm-ivory-1)',
                            },
                          },
                          label: { flex: 1 },
                        }}
                      />
                    );
                  })}
                </Stack>
              </Box>
            ))}
          </Stack>
        </ScrollArea>

        {/* Sidebar footer — Booth Loop control */}
        <Box
          p="sm"
          style={{
            borderTop: '1px solid var(--mantine-color-warm-ivory-3)',
            background: 'var(--mantine-color-warm-ivory-1)',
            flexShrink: 0,
          }}
        >
          {/* Booth Demo — loop until stopped */}
          {(() => {
            const isBoothActive = state.demo.active && state.demo.loop;
            const isAnyDemoActive = state.demo.active;
            return (
              <Card
                withBorder
                radius="lg"
                padding="sm"
                mb="sm"
                style={{
                  background: isBoothActive
                    ? 'linear-gradient(135deg, #1e3d2f 0%, #2d5a44 100%)'
                    : '#ffffff',
                  borderColor: isBoothActive ? 'rgba(203,166,90,0.35)' : undefined,
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                {isBoothActive && (
                  <Box
                    style={{
                      position: 'absolute', inset: 0,
                      background: 'radial-gradient(320px 120px at 90% 0%, rgba(203,166,90,0.18), transparent 60%)',
                      pointerEvents: 'none',
                    }}
                  />
                )}
                <Box style={{ position: 'relative' }}>
                  <Group gap="xs" mb={6}>
                    <Box
                      w={24} h={24}
                      style={{
                        borderRadius: 7,
                        background: isBoothActive
                          ? 'rgba(203,166,90,0.95)'
                          : 'linear-gradient(135deg, #fef6e6, #f0cf8a)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: isBoothActive ? '0 2px 8px rgba(203,166,90,0.35)' : undefined,
                      }}
                    >
                      {isBoothActive ? <IconRepeat size={12} color="white" /> : <IconSparkles size={12} color="var(--mantine-color-muted-gold-7)" />}
                    </Box>
                    <Text size="xs" fw={700} c={isBoothActive ? 'white' : undefined}>
                      {isBoothActive ? `Booth Loop · รอบ ${state.demo.loopCount}` : 'Booth Demo'}
                    </Text>
                    {isBoothActive && (
                      <Badge size="xs" variant="filled" color="muted-gold" ff="'Space Mono', monospace" style={{ height: 16 }}>
                        LOOP
                      </Badge>
                    )}
                  </Group>
                  <Text size="xs" lh={1.4} c={isBoothActive ? 'white' : 'dimmed'} mb={8} style={isBoothActive ? { opacity: 0.82 } : undefined}>
                    {isBoothActive
                      ? `Step ${state.demo.step}/${state.demo.totalSteps} · ${state.demo.title || 'กำลังรัน…' }`
                      : 'วนลูปโชว์ RAG แบบอัตโนมัติ — เหมาะสำหรับออกบูธ'}
                  </Text>
                  {isBoothActive ? (
                    <Button
                      size="xs"
                      fullWidth
                      variant="white"
                      color="forest-green"
                      leftSection={<IconPlayerStopFilled size={12} />}
                      onClick={() => dispatch({ type: 'demo/STOP' })}
                      styles={{ root: { fontWeight: 700 } }}
                    >
                      หยุดลูป
                    </Button>
                  ) : (
                    <Group gap={6} grow>
                      <Button
                        size="xs"
                        variant="filled"
                        color="forest-green"
                        leftSection={<IconPlayerPlayFilled size={12} />}
                        onClick={() => dispatch({ type: 'demo/START', payload: { loop: true } })}
                        styles={{ root: { fontWeight: 700 } }}
                      >
                        รัน Booth Loop
                      </Button>
                      <Tooltip label="รันรอบเดียวแล้วหยุด (โหมด Pitch)">
                        <Button
                          size="xs"
                          variant="outline"
                          color="forest-green"
                          onClick={() => dispatch({ type: 'demo/START', payload: { loop: false } })}
                          px={8}
                        >
                          ครั้งเดียว
                        </Button>
                      </Tooltip>
                    </Group>
                  )}
                  {isAnyDemoActive && !isBoothActive && (
                    <Button
                      size="xs"
                      fullWidth
                      variant="subtle"
                      color="gray"
                      mt={6}
                      leftSection={<IconPlayerStopFilled size={12} />}
                      onClick={() => dispatch({ type: 'demo/STOP' })}
                    >
                      หยุด
                    </Button>
                  )}
                </Box>
              </Card>
            );
          })()}
          <Card withBorder radius="md" padding="sm" bg="white" shadow="xs" mb="sm">
            <Group gap="xs" mb={6}>
              <Box
                w={24} h={24}
                style={{
                  borderRadius: 7,
                  background: 'linear-gradient(135deg, #fef6e6, #f0cf8a)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <IconSparkles size={12} color="var(--mantine-color-muted-gold-7)" />
              </Box>
              <Text size="xs" fw={700}>Pro tip</Text>
            </Group>
            <Text size="xs" c="dimmed" lh={1.4}>
              Complete stage checkpoints to keep loss within the green band.
            </Text>
          </Card>

          <Group justify="space-between" wrap="nowrap">
            <Group gap={6}>
              <ActionIcon variant="subtle" color="gray" size="sm" radius="md">
                <IconSettings size={14} />
              </ActionIcon>
              <Text fz={10} c="dimmed" ff="'Space Mono', monospace">v2.4.1</Text>
            </Group>
            <Group gap={4}>
              <Box w={6} h={6} bg="green.5" style={{ borderRadius: '50%' }} />
              <Text fz={10} fw={600} c="green.7" ff="'Space Mono', monospace">Synced</Text>
            </Group>
          </Group>
        </Box>
      </AppShell.Navbar>

      {/* ─── Main Content ─── */}
      <AppShell.Main
        style={{
          background: '#faf8f4',
          backgroundImage:
            'radial-gradient(rgba(30,61,47,0.04) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          backgroundPosition: '-1px -1px',
          minHeight: '100vh',
        }}
      >
        <Box style={{ minHeight: 'calc(100vh - 56px)' }}>
          {children}
        </Box>
      </AppShell.Main>
    </AppShell>
  );
}
