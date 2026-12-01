// Derived values for the cart page. All money comes from the server's CartResponse; nothing
// here re-prices the cart, it only explains the server's numbers.

function round2(value) {
  return Math.round(value * 100) / 100
}

/**
 * Free-delivery progress. Delivery is free when the subtotal is strictly ABOVE
 * `cart.freeDeliveryAbove` (₹500 by default), so at exactly ₹500 the customer still pays.
 * `free` follows the server's deliveryCharge, never a local guess.
 */
export function freeDeliveryProgress(cart) {
  const subtotal = Number(cart?.subtotal || 0)
  const threshold = Number(cart?.freeDeliveryAbove ?? 500)
  const deliveryCharge = Number(cart?.deliveryCharge || 0)
  const free = subtotal > 0 && deliveryCharge === 0
  const shortfall = free ? 0 : round2(Math.max(0, threshold - subtotal) + 0.01)
  const percent = threshold > 0 ? Math.min(100, Math.round((subtotal / threshold) * 100)) : 100
  return { free, shortfall, percent: free ? 100 : percent, threshold }
}

/** Lines the customer must fix before checkout (server-flagged problems). */
export function problemLines(cart) {
  return (cart?.items || []).filter((line) => line.problem)
}
