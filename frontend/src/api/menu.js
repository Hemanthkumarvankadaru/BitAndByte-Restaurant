import api from './axios'

export const menuApi = {
  getMenu: async (params = {}) => {
    const res = await api.get('/api/menu', { params })
    return res.data.data
  },

  getMenuItem: async (id) => {
    const res = await api.get(`/api/menu/${id}`)
    return res.data.data
  },

  getCategories: async () => {
    const res = await api.get('/api/categories')
    return res.data.data
  },

  getCategory: async (id) => {
    const res = await api.get(`/api/categories/${id}`)
    return res.data.data
  },
}
