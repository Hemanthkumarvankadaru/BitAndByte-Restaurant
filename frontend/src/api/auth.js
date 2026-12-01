import api, { setAccessToken, setRefreshToken, clearTokens, getRefreshToken } from './axios'

export const authApi = {
  login: async (credentials) => {
    const res = await api.post('/api/auth/login', credentials)
    const { accessToken, refreshToken, user } = res.data.data
    setAccessToken(accessToken)
    setRefreshToken(refreshToken)
    return user
  },

  register: async (data) => {
    const res = await api.post('/api/auth/register', data)
    const { accessToken, refreshToken, user } = res.data.data
    setAccessToken(accessToken)
    setRefreshToken(refreshToken)
    return user
  },

  logout: async () => {
    try {
      const refreshToken = getRefreshToken()
      if (refreshToken) {
        await api.post('/api/auth/logout', { refreshToken })
      }
    } catch {
      // Ignore logout failure and clear tokens anyway
    } finally {
      clearTokens()
    }
  },

  getCurrentUser: async () => {
    const res = await api.get('/api/auth/me')
    return res.data.data
  },

  updateProfile: async (data) => {
    const res = await api.put('/api/profile', data)
    return res.data.data
  },

  changePassword: async (data) => {
    const res = await api.put('/api/profile/password', data)
    return res.data.data
  },
}
