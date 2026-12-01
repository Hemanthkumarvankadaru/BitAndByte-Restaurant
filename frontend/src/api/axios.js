import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''

// Main axios instance — all API calls go through this
const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  // Arrays go out as repeated params (status=A&status=B), which Spring binds to a List.
  paramsSerializer: { indexes: null },
})

/** Fired on window when the refresh token is rejected and the session is over. */
export const SESSION_EXPIRED_EVENT = 'bb:session-expired'

const REFRESH_TOKEN_KEY = 'bb_refresh_token'

// Token storage (access token in memory, refresh token in localStorage)
let accessToken = null

export function setAccessToken(token) {
  accessToken = token
}

export function getAccessToken() {
  return accessToken
}

// localStorage can throw (blocked storage, private mode); the app then works for this visit only.
export function setRefreshToken(token) {
  try {
    if (token) {
      localStorage.setItem(REFRESH_TOKEN_KEY, token)
    } else {
      localStorage.removeItem(REFRESH_TOKEN_KEY)
    }
  } catch {
    // ignore
  }
}

export function getRefreshToken() {
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function clearTokens() {
  accessToken = null
  setRefreshToken(null)
}

// Attach access token to every request
api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

// On 401, try refreshing once then retry the failed request
let isRefreshing = false
let failedQueue = []

function processQueue(error, token = null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error)
    } else {
      resolve(token)
    }
  })
  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (!error || !error.config) {
      return Promise.reject(error)
    }
    const original = error.config

    // Only retry on 401 and not already retried. A 401 from login, register, refresh or logout
    // means bad credentials or a dead token, not an expired access token.
    const isAuthCall = /\/api\/auth\/(login|register|refresh|logout)$/.test(original.url || '')
    if (error.response?.status !== 401 || original._retry || isAuthCall) {
      return Promise.reject(error)
    }

    const refreshToken = getRefreshToken()
    if (!refreshToken) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      // Queue this request while refresh is in progress
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      }).then((token) => {
        original.headers.Authorization = `Bearer ${token}`
        return api(original)
      })
    }

    original._retry = true
    isRefreshing = true

    try {
      const res = await axios.post(`${API_BASE}/api/auth/refresh`, {
        refreshToken,
      })
      const { accessToken: newAccess, refreshToken: newRefresh } = res.data.data
      setAccessToken(newAccess)
      setRefreshToken(newRefresh)
      processQueue(null, newAccess)
      original.headers.Authorization = `Bearer ${newAccess}`
      return api(original)
    } catch (refreshError) {
      processQueue(refreshError, null)
      clearTokens()
      // No hard redirect: AuthProvider clears the user and the route guards send protected
      // pages to /login with a return path. Guests on public pages stay where they are.
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)

export default api
