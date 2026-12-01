import api from './axios'

export const cartApi = {
  getCart: async () => {
    const res = await api.get('/api/cart')
    return res.data.data
  },

  addItem: async (menuItemId, quantity = 1) => {
    const res = await api.post('/api/cart/items', { menuItemId, quantity })
    return res.data.data
  },

  updateQuantity: async (menuItemId, quantity) => {
    const res = await api.put(`/api/cart/items/${menuItemId}`, { quantity })
    return res.data.data
  },

  removeItem: async (menuItemId) => {
    const res = await api.delete(`/api/cart/items/${menuItemId}`)
    return res.data.data
  },

  clearCart: async () => {
    const res = await api.delete('/api/cart')
    return res.data.data
  },
}
