import { useContext } from 'react'
import { ColorModeContext } from '../context/contexts'

/** `{ mode, setMode, toggleMode }` for the light and dark theme. */
export function useColorMode() {
  const context = useContext(ColorModeContext)
  if (!context) {
    throw new Error('useColorMode must be used within a ColorModeProvider')
  }
  return context
}
