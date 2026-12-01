import { createTheme } from '@mui/material/styles'

// BitAndByte yellow theme in light and dark mode.
//
// Pages use palette paths in `sx` (for example `bgcolor: 'background.paper'`,
// `color: 'text.primary'`, `bgcolor: 'brand.soft'`) instead of hex colours, so both modes work.
// The `brand` tokens below cover the tinted surfaces the design uses.

const YELLOW = '#FFC107'
const AMBER = '#FFA000'
const INK = '#1A1A1A'

const brand = {
  light: {
    accent: AMBER, // links, prices, small highlights on a light surface
    soft: '#FFF9C4', // yellow-tinted surface (chips, quantity box, icons)
    softer: '#FFFDF5', // very light yellow panel
    border: '#FFE082', // yellow outline
    subtle: '#FAFAFA', // neutral raised area inside a card
    successSoft: '#E8F5E9',
    errorSoft: '#FFEBEE',
    infoSoft: '#E3F2FD',
    warningSoft: '#FFF3E0',
    onYellow: INK, // text and icons placed on the yellow
  },
  dark: {
    accent: YELLOW,
    soft: 'rgba(255, 193, 7, 0.14)',
    softer: 'rgba(255, 193, 7, 0.06)',
    border: 'rgba(255, 193, 7, 0.35)',
    subtle: 'rgba(255, 255, 255, 0.04)',
    successSoft: 'rgba(76, 175, 80, 0.16)',
    errorSoft: 'rgba(244, 67, 54, 0.16)',
    infoSoft: 'rgba(33, 150, 243, 0.16)',
    warningSoft: 'rgba(255, 152, 0, 0.16)',
    onYellow: INK,
  },
}

export function buildTheme(mode = 'light') {
  const dark = mode === 'dark'
  return createTheme({
    palette: {
      mode,
      primary: {
        main: YELLOW,
        light: '#FFD54F',
        dark: AMBER,
        contrastText: INK,
      },
      secondary: dark
        ? { main: '#F5F5F5', light: '#FFFFFF', dark: '#BDBDBD', contrastText: INK }
        : { main: INK, light: '#424242', dark: '#000000', contrastText: '#FFFFFF' },
      background: dark ? { default: '#121212', paper: '#1E1E1E' } : { default: '#FAFAFA', paper: '#FFFFFF' },
      text: dark
        ? { primary: '#F5F5F5', secondary: '#B0B0B0', disabled: '#757575' }
        : { primary: INK, secondary: '#666666', disabled: '#9E9E9E' },
      success: { main: dark ? '#66BB6A' : '#2E7D32' },
      error: { main: dark ? '#EF5350' : '#D32F2F' },
      warning: { main: dark ? '#FFA726' : '#ED6C02' },
      info: { main: dark ? '#42A5F5' : '#1976D2' },
      divider: dark ? 'rgba(255, 255, 255, 0.12)' : '#E0E0E0',
      brand: dark ? brand.dark : brand.light,
    },
    typography: {
      fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
      h1: { fontWeight: 800, letterSpacing: '-0.02em' },
      h2: { fontWeight: 700, letterSpacing: '-0.01em' },
      h3: { fontWeight: 700 },
      h4: { fontWeight: 600 },
      h5: { fontWeight: 600 },
      h6: { fontWeight: 600 },
      button: { fontWeight: 600, textTransform: 'none' },
    },
    shape: { borderRadius: 12 },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            padding: '10px 24px',
            fontSize: '0.95rem',
            boxShadow: 'none',
            '&:hover': { boxShadow: '0 2px 8px rgba(255,193,7,0.3)' },
          },
          containedPrimary: {
            color: INK,
            background: `linear-gradient(135deg, ${YELLOW} 0%, #FFD54F 100%)`,
            '&:hover': {
              background: `linear-gradient(135deg, ${AMBER} 0%, ${YELLOW} 100%)`,
            },
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 16,
            backgroundImage: 'none',
            boxShadow: dark
              ? '0 1px 3px rgba(0,0,0,0.5)'
              : '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)',
            transition: 'box-shadow 0.2s ease, transform 0.2s ease',
            '&:hover': {
              boxShadow: dark ? '0 10px 25px rgba(0,0,0,0.6)' : '0 10px 25px rgba(0,0,0,0.1)',
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 500 },
        },
      },
      MuiTextField: {
        defaultProps: { variant: 'outlined', size: 'medium' },
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              borderRadius: 10,
            },
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundColor: dark ? '#1E1E1E' : '#FFFFFF',
            backgroundImage: 'none',
            color: dark ? '#F5F5F5' : INK,
            boxShadow: dark ? '0 1px 3px rgba(0,0,0,0.6)' : '0 1px 3px rgba(0,0,0,0.08)',
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: { borderRadius: 16 },
        },
      },
      MuiSkeleton: {
        styleOverrides: {
          root: { borderRadius: 8 },
        },
      },
    },
  })
}

const theme = buildTheme('light')
export default theme
