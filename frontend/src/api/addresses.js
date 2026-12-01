import api from './axios'

export const addressesApi = {
  getAddresses: async () => {
    const res = await api.get('/api/addresses')
    return res.data.data
  },

  createAddress: async (data) => {
    const res = await api.post('/api/addresses', data)
    return res.data.data
  },

  updateAddress: async (id, data) => {
    const res = await api.put(`/api/addresses/${id}`, data)
    return res.data.data
  },

  deleteAddress: async (id) => {
    const res = await api.delete(`/api/addresses/${id}`)
    return res.data.data
  },
}
