import api from './axios'

// Kitchen Display System. Open to KITCHEN and ADMIN.
// Both calls return the backend OrderResponse shape: id, orderNumber, status, orderedAt,
// deliveryAddress { name, ... }, items [{ menuItemId, itemName, quantity, veg }], payments,
// allowedNextStatuses (what the kitchen may move this ticket to).
export const kitchenApi = {
  /** CONFIRMED and PREPARING orders, oldest first. */
  getActiveOrders: async () => {
    const res = await api.get('/api/kitchen/orders')
    return res.data.data ?? []
  },

  /** Kitchen may only do CONFIRMED -> PREPARING and PREPARING -> OUT_FOR_DELIVERY (409 otherwise). */
  updateStatus: async (orderId, status) => {
    const res = await api.patch(`/api/kitchen/orders/${orderId}/status`, { status })
    return res.data.data
  },
}
