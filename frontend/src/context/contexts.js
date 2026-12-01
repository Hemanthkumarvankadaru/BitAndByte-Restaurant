import { createContext } from 'react'

// Context objects live here, apart from their providers, so the provider files only export
// components (React fast refresh needs that). Read them through the hooks in src/hooks.

export const AuthContext = createContext(null)
export const CartContext = createContext(null)
export const ColorModeContext = createContext(null)
