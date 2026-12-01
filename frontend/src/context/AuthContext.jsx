import { useCallback, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { authApi } from '../api/auth'
import { SESSION_EXPIRED_EVENT, clearTokens, getRefreshToken } from '../api/axios'
import { AuthContext } from './contexts'

/**
 * Who is logged in. On start, a stored refresh token is used to restore the session; if that
 * fails the visitor simply continues as a guest. When the session ends mid-visit (refresh token
 * rejected), the user is cleared and the route guards send them to login with a return path.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    try {
      const userData = await authApi.getCurrentUser()
      setUser(userData)
      return userData
    } catch {
      setUser(null)
      clearTokens()
      return null
    }
  }, [])

  useEffect(() => {
    let active = true
    const initAuth = async () => {
      if (getRefreshToken()) {
        await refreshUser()
      }
      if (active) {
        setLoading(false)
      }
    }
    initAuth()
    return () => {
      active = false
    }
  }, [refreshUser])

  useEffect(() => {
    const onExpired = () => {
      setUser((current) => {
        if (current) {
          toast.error('Your session has ended. Please log in again.')
        }
        return null
      })
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  }, [])

  const login = useCallback(async (credentials) => {
    const userData = await authApi.login(credentials)
    setUser(userData)
    return userData
  }, [])

  const register = useCallback(async (data) => {
    const userData = await authApi.register(data)
    setUser(userData)
    return userData
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: !!user,
      isAdmin: user?.role === 'ADMIN',
      isKitchen: user?.role === 'KITCHEN',
      isCustomer: user?.role === 'CUSTOMER',
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, loading, login, register, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
