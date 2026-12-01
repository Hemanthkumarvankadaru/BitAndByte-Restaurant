import { useCallback, useState } from 'react'
import { paymentsApi } from '../api/payments'
import { errorCode } from '../utils/apiErrors'

const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js'
let scriptPromise = null

/** Loads Razorpay Checkout once, on first use (gap G37). */
export function loadRazorpayScript() {
  if (window.Razorpay) {
    return Promise.resolve(true)
  }
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve) => {
      const script = document.createElement('script')
      script.src = CHECKOUT_SRC
      script.async = true
      script.onload = () => resolve(true)
      script.onerror = () => {
        scriptPromise = null // allow a retry later
        resolve(false)
      }
      document.body.appendChild(script)
    })
  }
  return scriptPromise
}

/**
 * Pays one PENDING order through Razorpay Checkout.
 *
 * `pay(order, prefill)` resolves to one of:
 *  - `{ status: 'paid', order }`       signature verified by the backend, order CONFIRMED
 *  - `{ status: 'dismissed' }`          the customer closed the widget; the order stays PENDING
 *  - `{ status: 'simulate' }`           dev build and the backend has no Razorpay keys: use the
 *                                       test payment page instead
 * and throws for real failures (network, failed payment, invalid signature).
 */
export function useRazorpayCheckout() {
  const [busy, setBusy] = useState(false)

  const pay = useCallback(async (order, prefill = {}) => {
    setBusy(true)
    try {
      let rzpOrder
      try {
        rzpOrder = await paymentsApi.createRazorpayOrder(order.id)
      } catch (err) {
        if (errorCode(err) === 'RAZORPAY_NOT_CONFIGURED' && import.meta.env.DEV) {
          return { status: 'simulate' }
        }
        throw err
      }

      const loaded = await loadRazorpayScript()
      if (!loaded) {
        throw new Error('Could not load Razorpay. Check your connection and try again.')
      }

      const keyId = rzpOrder.razorpayKeyId || import.meta.env.VITE_RAZORPAY_KEY_ID
      const response = await new Promise((resolve, reject) => {
        const widget = new window.Razorpay({
          key: keyId,
          order_id: rzpOrder.razorpayOrderId,
          amount: rzpOrder.amountInPaise,
          currency: rzpOrder.currency,
          name: 'BitAndByte',
          description: `Order ${rzpOrder.receipt}`,
          prefill,
          theme: { color: '#FFC107' },
          handler: resolve,
          modal: { ondismiss: () => resolve(null) },
        })
        widget.on('payment.failed', (event) => {
          reject(new Error(event?.error?.description || 'Payment failed. You can try again.'))
        })
        widget.open()
      })

      if (!response) {
        return { status: 'dismissed' }
      }
      const paid = await paymentsApi.verify({
        razorpayOrderId: response.razorpay_order_id,
        razorpayPaymentId: response.razorpay_payment_id,
        razorpaySignature: response.razorpay_signature,
      })
      return { status: 'paid', order: paid }
    } finally {
      setBusy(false)
    }
  }, [])

  return { pay, busy }
}
