import api from './axios'

export const testPaymentApi = {
  simulate: async (orderId, action) => {
    const res = await api.post(`/api/payments/test/${orderId}/simulate?action=${action}`)
    return res.data.data
  },
}
