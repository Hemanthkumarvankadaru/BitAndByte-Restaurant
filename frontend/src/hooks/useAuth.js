import { useContext } from 'react'
import { AuthContext } from '../context/contexts'

/**
 * `{ user, loading, isAuthenticated, isAdmin, isKitchen, isCustomer, login, register, logout, refreshUser }`.
 */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
