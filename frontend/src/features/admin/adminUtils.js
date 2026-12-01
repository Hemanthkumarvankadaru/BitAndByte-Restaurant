// Helpers shared by the admin pages: data loading, error parsing and Asia/Kolkata formatting.
import { useCallback, useEffect, useState } from 'react'
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, formatDateTime, formatINR } from '../../utils/format'
import { errorCode, errorMessage } from '../../utils/apiErrors'

// Shared app-wide helpers, re-exported so admin files import from one place.
export { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, errorCode, errorMessage, formatDateTime, formatINR }

export const STORE_TIME_ZONE = 'Asia/Kolkata'

/**
 * Runs `load()` whenever `load` changes (wrap it in useCallback with the request params as deps)
 * or `reload()` is called. State is only set from the promise callbacks, and `loading` is derived,
 * so the effect never sets state synchronously. The previous `data` stays visible while the next
 * request runs, so tables do not flash empty between pages.
 */
export function useAdminQuery(load) {
  const [token, setToken] = useState(0)
  const [state, setState] = useState({ load: null, token: -1, data: undefined, error: null })

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(load)
      .then(
        (data) => {
          if (active) setState({ load, token, data, error: null })
        },
        (error) => {
          if (active) setState({ load, token, data: undefined, error })
        },
      )
    return () => {
      active = false
    }
  }, [load, token])

  const reload = useCallback(() => setToken((t) => t + 1), [])
  const loading = state.load !== load || state.token !== token
  return { data: state.data, error: state.error, loading, reload }
}

/** The standard error body `{ status, error, message, fieldErrors }`, or null for network errors. */
export function errorBody(err) {
  return err?.response?.data && typeof err.response.data === 'object' ? err.response.data : null
}

/** `fieldErrors` as `{ field: message }`. Several messages for one field are joined. */
export function fieldErrorMap(err) {
  const map = {}
  for (const fe of errorBody(err)?.fieldErrors || []) {
    map[fe.field] = map[fe.field] ? `${map[fe.field]}; ${fe.message}` : fe.message
  }
  return map
}

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  timeZone: STORE_TIME_ZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

/** A `yyyy-MM-dd` business day from the API (already a store-zone day), for display. */
export function formatDay(isoDate) {
  if (!isoDate) return '—'
  // Noon UTC keeps the calendar day the same in Asia/Kolkata.
  return dateFormat.format(new Date(`${isoDate}T12:00:00Z`))
}

// en-CA formats as yyyy-MM-dd, the format the API and <input type="date"> use.
const isoDayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: STORE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Today in the store time zone, as `yyyy-MM-dd`. Call from event handlers or state initialisers. */
export function storeToday() {
  return isoDayFormat.format(new Date())
}

/** `yyyy-MM-dd` plus `days` (may be negative). */
export function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']

/** Button text for moving an order to a status. */
export const ORDER_ACTION_LABEL = {
  CONFIRMED: 'Confirm order',
  PREPARING: 'Start preparing',
  OUT_FOR_DELIVERY: 'Send out for delivery',
  DELIVERED: 'Mark delivered',
  CANCELLED: 'Cancel order',
}

/**
 * The restaurant only takes online payments (Razorpay). Cash on delivery is not offered, so it is
 * never named in the admin UI; any other method shows as a plain "Payment".
 */
export function paymentMethodLabel(method) {
  return method === 'RAZORPAY' ? 'Online' : 'Payment'
}

/** `''` and whitespace become null, because the API rejects an empty image URL. */
export function blankToNull(value) {
  const trimmed = typeof value === 'string' ? value.trim() : value
  return trimmed === '' || trimmed == null ? null : trimmed
}
