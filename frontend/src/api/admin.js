import api from './axios'

export const adminApi = {
  getDashboard: async () => {
    const res = await api.get('/api/admin/dashboard')
    return res.data.data
  },

  getRevenueReport: async (params = {}) => {
    const res = await api.get('/api/admin/reports/revenue', { params })
    return res.data.data
  },

  getMenuItems: async (params = {}) => {
    const res = await api.get('/api/admin/menu-items', { params })
    return res.data.data
  },

  getMenuItem: async (id) => {
    const res = await api.get(`/api/admin/menu-items/${id}`)
    return res.data.data
  },

  createMenuItem: async (data) => {
    const res = await api.post('/api/admin/menu-items', data)
    return res.data.data
  },

  updateMenuItem: async (id, data) => {
    const res = await api.put(`/api/admin/menu-items/${id}`, data)
    return res.data.data
  },

  deleteMenuItem: async (id) => {
    const res = await api.delete(`/api/admin/menu-items/${id}`)
    return res.data.data
  },

  /** `version` is optional: send the one you loaded to get 409 CONCURRENT_UPDATE on a stale edit. */
  updateStock: async (id, stockQuantity, version) => {
    const body = version == null ? { stockQuantity } : { stockQuantity, version }
    const res = await api.patch(`/api/admin/menu-items/${id}/stock`, body)
    return res.data.data
  },

  getCategories: async () => {
    const res = await api.get('/api/admin/categories')
    return res.data.data
  },

  createCategory: async (data) => {
    const res = await api.post('/api/admin/categories', data)
    return res.data.data
  },

  updateCategory: async (id, data) => {
    const res = await api.put(`/api/admin/categories/${id}`, data)
    return res.data.data
  },

  deleteCategory: async (id) => {
    const res = await api.delete(`/api/admin/categories/${id}`)
    return res.data.data
  },

  /** Kitchen staff who forgot their password and wait for approval. */
  getPasswordRequests: async () => {
    const res = await api.get('/api/admin/password-requests')
    return res.data.data
  },

  approvePasswordRequest: (id, email) => api.post(`/api/admin/password-requests/${id}/approve`, { email }),

  rejectPasswordRequest: (id) => api.delete(`/api/admin/password-requests/${id}`),

  /** The logged-in admin's own address. */
  changeOwnEmail: async (data) => {
    const res = await api.put('/api/admin/account/email', data)
    return res.data.data
  },

  getOrders: async (params = {}) => {
    const res = await api.get('/api/admin/orders', { params })
    return res.data.data
  },

  getOrder: async (id) => {
    const res = await api.get(`/api/admin/orders/${id}`)
    return res.data.data
  },

  /** `reason` is stored as the cancel reason when `status` is CANCELLED, ignored otherwise. */
  updateOrderStatus: async (id, status, reason) => {
    const body = reason ? { status, reason } : { status }
    const res = await api.patch(`/api/admin/orders/${id}/status`, body)
    return res.data.data
  },
}
