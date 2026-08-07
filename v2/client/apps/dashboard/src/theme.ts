import { createTheme } from '@mantine/core';
import { harvestTheme } from '@prime-my-brain/ui';

/**
 * Dashboard Theme — Production Grade
 * Refined data surfaces, forms, tables, and overlays for admin/monitor use.
 */
export const theme = createTheme({
  ...harvestTheme,
  components: {
    ...harvestTheme.components,
    Card: {
      defaultProps: {
        radius: 'lg',
        withBorder: true,
      },
      styles: {
        root: {
          backgroundColor: '#ffffff',
          borderColor: 'var(--mantine-color-warm-ivory-3)',
          boxShadow: '0 1px 2px rgba(30,61,47,0.04)',
        },
        section: {
          backgroundColor: '#ffffff',
          borderColor: 'var(--mantine-color-warm-ivory-3)',
        },
      },
    },
    Paper: {
      styles: {
        root: {
          borderColor: 'var(--mantine-color-warm-ivory-3)',
        },
      },
    },
    Modal: {
      defaultProps: { radius: 'lg', centered: true, shadow: 'xl' },
      styles: {
        content: {
          backgroundColor: '#ffffff',
          overflow: 'hidden',
        },
        header: {
          backgroundColor: '#ffffff',
          borderBottom: '1px solid var(--mantine-color-warm-ivory-3)',
          padding: '16px 20px',
        },
        title: {
          fontWeight: 700,
          fontFamily: "'Montserrat', sans-serif",
        },
        body: {
          backgroundColor: '#ffffff',
          padding: '20px',
        },
        close: {
          borderRadius: '8px',
        },
      },
    },
    Drawer: {
      defaultProps: { radius: 0 },
      styles: {
        content: { backgroundColor: '#fefdfb' },
        header: { backgroundColor: '#fefdfb' },
      },
    },
    Table: {
      styles: {
        table: { backgroundColor: '#ffffff' },
        th: {
          fontFamily: "'Space Mono', monospace",
          fontSize: '10px',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--mantine-color-dimmed)',
          fontWeight: 600,
          background: 'var(--mantine-color-warm-ivory-1)',
        },
        td: { fontSize: '13px' },
      },
    },
    Tabs: {
      styles: {
        tab: {
          fontWeight: 600,
          fontSize: '13px',
          '&[data-active]': { color: 'var(--mantine-color-forest-green-6)' },
        },
      },
    },
    NavLink: {
      styles: {
        root: {
          borderRadius: '10px',
          fontWeight: 500,
          transition: 'all 0.16s ease',
        },
      },
    },
    TextInput: {
      defaultProps: { size: 'sm', radius: 'md' },
      styles: {
        input: {
          backgroundColor: '#ffffff',
          borderColor: 'var(--mantine-color-warm-ivory-4)',
          transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
          ':focus': { borderColor: 'var(--mantine-color-forest-green-5)' },
        },
        label: { fontWeight: 600, fontSize: '12px', marginBottom: 4 },
      },
    },
    Select: {
      defaultProps: { size: 'sm', radius: 'md' },
      styles: {
        input: {
          backgroundColor: '#ffffff',
          borderColor: 'var(--mantine-color-warm-ivory-4)',
        },
        label: { fontWeight: 600, fontSize: '12px', marginBottom: 4 },
      },
    },
    NumberInput: {
      defaultProps: { size: 'sm', radius: 'md' },
      styles: {
        input: {
          backgroundColor: '#ffffff',
          borderColor: 'var(--mantine-color-warm-ivory-4)',
        },
        label: { fontWeight: 600, fontSize: '12px', marginBottom: 4 },
      },
    },
    Textarea: {
      defaultProps: { radius: 'md' },
      styles: {
        input: {
          backgroundColor: '#ffffff',
          borderColor: 'var(--mantine-color-warm-ivory-4)',
        },
        label: { fontWeight: 600, fontSize: '12px', marginBottom: 4 },
      },
    },
    Badge: {
      defaultProps: { radius: 'sm' },
    },
    Progress: {
      defaultProps: { radius: 'xl' },
    },
    Skeleton: {
      defaultProps: { animate: true, radius: 'md' },
    },
    Tooltip: {
      defaultProps: { withArrow: true, radius: 'md' },
    },
  },
});
