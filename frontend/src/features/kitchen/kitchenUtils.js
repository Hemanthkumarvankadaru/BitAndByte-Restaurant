// Helpers shared by the kitchen display. No React in here.

/** Cooking target before a ticket counts as overdue (and auto-advance kicks in). */
export const COOKING_TARGET_SECONDS = 300

/** Background sync interval while the tab is visible. */
export const POLL_MS = 5000

/** A ticket waiting longer than this since it was placed is highlighted. */
export const LONG_WAIT_SECONDS = 30 * 60

/** Statuses that stay on the kitchen display. */
export const ACTIVE_STATUSES = ['CONFIRMED', 'PREPARING']

const STORE_TZ = 'Asia/Kolkata'

/** Button text and colour for each status the kitchen can move a ticket to. */
export const ACTIONS = {
  PREPARING: { label: 'Start cooking', color: 'warning', done: 'moved to cooking' },
  OUT_FOR_DELIVERY: { label: 'Ready, dispatch', color: 'success', done: 'is ready and dispatched' },
}

export function actionFor(status) {
  return (
    ACTIONS[status] ?? {
      label: `Move to ${status.toLowerCase().replaceAll('_', ' ')}`,
      color: 'primary',
      done: `moved to ${status.toLowerCase().replaceAll('_', ' ')}`,
    }
  )
}

/** "14:05:09" in store time. */
export function formatClock(ms) {
  return new Date(ms).toLocaleTimeString('en-IN', {
    timeZone: STORE_TZ,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

/** "14:05" in store time, from an ISO instant. */
export function formatTime(iso) {
  if (!iso) return '--:--'
  return new Date(iso).toLocaleTimeString('en-IN', {
    timeZone: STORE_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

/** Seconds from `fromMs` to `nowMs`, never negative (client and server clocks can differ a bit). */
export function secondsBetween(fromMs, nowMs) {
  if (!Number.isFinite(fromMs) || !Number.isFinite(nowMs)) return 0
  return Math.max(0, Math.floor((nowMs - fromMs) / 1000))
}

/** "04:59" or "1:02:03". */
export function formatTimer(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${String(m).padStart(2, '0')}:${sec}`
}

/** "45s", "12m", "1h 05m". */
export function formatWait(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m`
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`
}

export function isPaid(order) {
  return Array.isArray(order.payments) && order.payments.some((p) => p.status === 'SUCCESS')
}

export function errorMessage(err, fallback) {
  return err?.response?.data?.message || fallback
}

// Cooking start times. The backend does not record when a ticket entered PREPARING, so this
// screen notes it (when it starts cooking, or first sees a PREPARING ticket) and keeps it in
// localStorage so a reload does not reset the timers.
const COOK_STARTS_KEY = 'bb_kds_cook_starts'

export function loadCookStarts() {
  try {
    const parsed = JSON.parse(localStorage.getItem(COOK_STARTS_KEY) || '{}')
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveCookStarts(starts) {
  try {
    localStorage.setItem(COOK_STARTS_KEY, JSON.stringify(starts))
  } catch {
    // storage blocked: timers still work for this visit
  }
}
