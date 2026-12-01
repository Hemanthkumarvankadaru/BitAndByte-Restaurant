import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { kitchenApi } from '../../api/kitchen'
import {
  ACTIVE_STATUSES,
  COOKING_TARGET_SECONDS,
  POLL_MS,
  actionFor,
  errorMessage,
  loadCookStarts,
  saveCookStarts,
} from './kitchenUtils'

/** Keeps a cooking start for every PREPARING ticket in `list` and drops the rest. */
function syncCookStarts(prev, list, seenAt) {
  const next = {}
  let changed = false
  for (const order of list) {
    if (order.status !== 'PREPARING') continue
    if (prev[order.id]) {
      next[order.id] = prev[order.id]
    } else {
      next[order.id] = seenAt
      changed = true
    }
  }
  if (Object.keys(prev).length !== Object.keys(next).length) changed = true
  return changed ? next : prev
}

/**
 * Live kitchen tickets: polls every POLL_MS while the tab is visible, moves tickets with a
 * per-order in-flight guard, and (optionally) auto-dispatches tickets cooked past the target.
 */
export function useKitchenTickets({ autoAdvance }) {
  const [orders, setOrders] = useState([])
  const [phase, setPhase] = useState('loading') // 'loading' | 'ready' | 'error'
  const [syncFailed, setSyncFailed] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [pending, setPending] = useState({}) // orderId -> target status being sent
  const [cookStarts, setCookStarts] = useState(loadCookStarts)
  const [now, setNow] = useState(() => Date.now())

  const mountedRef = useRef(false)
  const seqRef = useRef(0) // newest load wins; older responses are dropped
  const fetchingRef = useRef(false)
  const inFlightRef = useRef(new Set())
  const autoFailedRef = useRef(new Set())
  const latestRef = useRef({ orders, cookStarts, autoAdvance })

  useEffect(() => {
    latestRef.current = { orders, cookStarts, autoAdvance }
  })

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    saveCookStarts(cookStarts)
  }, [cookStarts])

  const applyOrders = useCallback((list) => {
    const seenAt = Date.now()
    setOrders(list)
    setCookStarts((prev) => syncCookStarts(prev, list, seenAt))
  }, [])

  const load = useCallback(
    async ({ force = false } = {}) => {
      if (fetchingRef.current && !force) return
      fetchingRef.current = true
      const seq = ++seqRef.current
      setIsRefreshing(true)
      try {
        const list = await kitchenApi.getActiveOrders()
        if (!mountedRef.current || seq !== seqRef.current) return
        applyOrders(list)
        setPhase('ready')
        setSyncFailed(false)
      } catch {
        if (!mountedRef.current || seq !== seqRef.current) return
        setSyncFailed(true)
        setPhase((p) => (p === 'loading' ? 'error' : p))
      } finally {
        fetchingRef.current = false
        if (mountedRef.current) setIsRefreshing(false)
      }
    },
    [applyOrders],
  )

  const move = useCallback(
    async (order, target, { auto = false } = {}) => {
      if (inFlightRef.current.has(order.id)) return
      inFlightRef.current.add(order.id)
      setPending((prev) => ({ ...prev, [order.id]: target }))
      const label = `#${order.orderNumber}`
      try {
        const updated = await kitchenApi.updateStatus(order.id, target)
        seqRef.current++ // ignore any poll that started before this change
        if (!mountedRef.current) return
        const startedAt = Date.now()
        const stillActive = ACTIVE_STATUSES.includes(updated.status)
        setOrders((prev) =>
          stillActive ? prev.map((o) => (o.id === updated.id ? updated : o)) : prev.filter((o) => o.id !== updated.id),
        )
        setCookStarts((prev) => {
          const next = { ...prev }
          if (updated.status === 'PREPARING') next[updated.id] = startedAt
          else delete next[updated.id]
          return next
        })
        const done = actionFor(updated.status).done
        toast.success(auto ? `Auto-advance: ${label} ${done}` : `${label} ${done}`)
        load({ force: true })
      } catch (err) {
        if (!mountedRef.current) return
        if (auto) autoFailedRef.current.add(order.id)
        const status = err?.response?.status
        if (status === 409) {
          toast.error(`${label}: ${errorMessage(err, 'This ticket was already moved.')}`)
          load({ force: true })
        } else if (status === 404) {
          toast.error(`${label}: ${errorMessage(err, 'Order not found.')}`)
          load({ force: true })
        } else {
          toast.error(`${label}: ${errorMessage(err, 'Could not update the ticket. Try again.')}`)
        }
      } finally {
        inFlightRef.current.delete(order.id)
        if (mountedRef.current) {
          setPending((prev) => {
            const next = { ...prev }
            delete next[order.id]
            return next
          })
        }
      }
    },
    [load],
  )

  // Poll while visible; pause when hidden and refresh as soon as the tab is visible again.
  useEffect(() => {
    let timer = null
    const start = () => {
      if (timer === null) timer = setInterval(() => load(), POLL_MS)
    }
    const stop = () => {
      if (timer !== null) clearInterval(timer)
      timer = null
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        stop()
      } else {
        load({ force: true })
        start()
      }
    }
    const first = setTimeout(() => load({ force: true }), 0)
    if (document.visibilityState !== 'hidden') start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearTimeout(first)
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [load])

  // One-second clock; also runs the auto-advance check.
  useEffect(() => {
    const timer = setInterval(() => {
      const t = Date.now()
      setNow(t)
      const { orders: list, cookStarts: starts, autoAdvance: enabled } = latestRef.current
      if (!enabled) return
      for (const order of list) {
        const startedAt = starts[order.id]
        if (
          order.status === 'PREPARING' &&
          startedAt &&
          order.allowedNextStatuses?.includes('OUT_FOR_DELIVERY') &&
          !autoFailedRef.current.has(order.id) &&
          (t - startedAt) / 1000 >= COOKING_TARGET_SECONDS
        ) {
          move(order, 'OUT_FOR_DELIVERY', { auto: true })
        }
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [move])

  const refresh = useCallback(() => load({ force: true }), [load])

  return { orders, phase, syncFailed, isRefreshing, pending, cookStarts, now, move, refresh }
}
