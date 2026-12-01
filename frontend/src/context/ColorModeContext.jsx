import { useMemo, useState } from 'react'
import { ThemeProvider } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import { buildTheme } from '../theme/theme'
import { ColorModeContext } from './contexts'

const COLOR_MODE_KEY = 'bb_color_mode'

// Stored choice first, then the operating system preference, then light.
function initialMode() {
  try {
    const stored = window.localStorage.getItem(COLOR_MODE_KEY)
    if (stored === 'light' || stored === 'dark') {
      return stored
    }
  } catch {
    // Storage can be blocked (private mode); fall through to the system preference.
  }
  try {
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark'
    }
  } catch {
    // matchMedia is missing in some test environments.
  }
  return 'light'
}

/** MUI theme in light or dark mode. The choice is remembered per browser. */
export function ColorModeProvider({ children }) {
  const [mode, setMode] = useState(initialMode)

  const value = useMemo(() => {
    const setAndStore = (next) => {
      setMode(next)
      try {
        window.localStorage.setItem(COLOR_MODE_KEY, next)
      } catch {
        // Not remembered, but the switch still works for this visit.
      }
    }
    return {
      mode,
      setMode: setAndStore,
      toggleMode: () => setAndStore(mode === 'dark' ? 'light' : 'dark'),
    }
  }, [mode])

  const theme = useMemo(() => buildTheme(mode), [mode])

  return (
    <ColorModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline enableColorScheme />
        {children}
      </ThemeProvider>
    </ColorModeContext.Provider>
  )
}
