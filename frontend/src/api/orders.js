import api from './axios'

export const ordersApi = {
  placeOrder: async (data) => {
    const res = await api.post('/api/orders', data)
    return res.data.data
  },

  getOrders: async (params = {}) => {
    const res = await api.get('/api/orders', { params })
    return res.data.data
  },

  getOrder: async (id) => {
    const res = await api.get(`/api/orders/${id}`)
    return res.data.data
  },

  cancelOrder: async (id, reason) => {
    const res = await api.post(`/api/orders/${id}/cancel`, { reason })
    return res.data.data
  },
}
