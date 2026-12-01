import api from './axios'

// Razorpay online payment (the only payment method; there is no cash on delivery).
export const paymentsApi = {
  /** Creates (or reuses) a Razorpay order for one of the customer's PENDING orders. */
  createRazorpayOrder: async (orderId) => {
    const res = await api.post('/api/payments/razorpay/order', { orderId })
    return res.data.data
  },

  /** Sends the three values Razorpay Checkout returns; answers the updated order. */
  verify: async ({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) => {
    const res = await api.post('/api/payments/razorpay/verify', {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    })
    return res.data.data
  },
}
