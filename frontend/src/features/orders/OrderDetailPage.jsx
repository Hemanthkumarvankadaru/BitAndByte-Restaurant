import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ordersApi } from '../../api/orders'
import { useAuth } from '../../hooks/useAuth'
import { useRazorpayCheckout } from '../../hooks/useRazorpayCheckout'
import OrderStatusBadge from '../../components/OrderStatusBadge'
import PageTransition from '../../components/PageTransition'
import { errorMessage } from '../../utils/apiErrors'
import { PAYMENT_STATUS_LABELS, formatDateTime, formatINR, formatTime } from '../../utils/format'

const PAYMENT_WINDOW_MINUTES = 30
const REFRESH_MS = 20000
const FINISHED = ['DELIVERED', 'CANCELLED']

/** The steps of an order, with the step index for each status. */
const STEPS = ['Placed', 'Paid & confirmed', 'Preparing', 'Out for delivery', 'Delivered']
const STEP_OF = { PENDING: 0, CONFIRMED: 1, PREPARING: 2, OUT_FOR_DELIVERY: 3, DELIVERED: 5 }

function stepCaption(index, order) {
  if (index === 0) return formatTime(order.orderedAt)
  if (index === 1) {
    const paid = order.payments?.find((p) => p.status === 'SUCCESS' && p.paidAt)
    return paid ? formatTime(paid.paidAt) : order.status === 'PENDING' ? 'Awaiting payment' : ''
  }
  if (index === 4) return formatTime(order.deliveredAt)
  return ''
}

export default function OrderDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()
  const { pay, busy: paying } = useRazorpayCheckout()

  const [order, setOrder] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const autoPayDone = useRef(false)

  const loadOrder = useCallback(async () => {
    try {
      setOrder(await ordersApi.getOrder(id))
      setLoadError('')
    } catch (err) {
      setLoadError(errorMessage(err, 'Could not load this order'))
    }
  }, [id])

  useEffect(() => {
    loadOrder()
  }, [loadOrder])

  // Keep an order in progress up to date, but not while the tab is hidden.
  const inProgress = order && !FINISHED.includes(order.status)
  useEffect(() => {
    if (!inProgress) return undefined
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') loadOrder()
    }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [inProgress, loadOrder])

  const handlePay = useCallback(async () => {
    if (!order) return
    try {
      const result = await pay(order, { name: user?.fullName, email: user?.email, contact: user?.phone })
      if (result.status === 'paid') {
        setOrder(result.order)
        toast.success('Payment received. Your order is confirmed!')
      } else if (result.status === 'simulate') {
        navigate(`/payment-test/${order.id}`)
      }
    } catch (err) {
      toast.error(err.response ? errorMessage(err) : err.message)
      loadOrder()
    }
  }, [order, pay, user, navigate, loadOrder])

  // "Pay now" from the order list opens the payment straight away, once.
  useEffect(() => {
    if (order?.status === 'PENDING' && searchParams.get('pay') === '1' && !autoPayDone.current) {
      autoPayDone.current = true
      setSearchParams({}, { replace: true })
      handlePay()
    }
  }, [order, searchParams, setSearchParams, handlePay])

  const handleCancel = async () => {
    setCancelling(true)
    try {
      setOrder(await ordersApi.cancelOrder(order.id, cancelReason.trim() || null))
      setCancelOpen(false)
      toast.success('Order cancelled')
    } catch (err) {
      toast.error(errorMessage(err, 'Could not cancel this order'))
      loadOrder()
    } finally {
      setCancelling(false)
    }
  }

  if (loadError && !order) {
    return (
      <Container maxWidth="sm" sx={{ py: 10, textAlign: 'center' }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {loadError}
        </Alert>
        <Button onClick={() => navigate('/orders')}>Back to my orders</Button>
      </Container>
    )
  }
  if (!order) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}>
        <CircularProgress aria-label="Loading order" />
      </Box>
    )
  }

  const isCancelled = order.status === 'CANCELLED'
  const isPending = order.status === 'PENDING'
  const canCancel = order.allowedNextStatuses?.includes('CANCELLED')
  const payBy = new Date(new Date(order.orderedAt).getTime() + PAYMENT_WINDOW_MINUTES * 60000)
  const refund = order.payments?.find((p) => p.status === 'REFUND_PENDING' || p.status === 'REFUNDED')

  return (
    <PageTransition>
      <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/orders')} sx={{ mb: 2, color: 'text.secondary' }}>
          Back to my orders
        </Button>

        <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3 }}>
          <CardContent sx={{ p: { xs: 2, sm: 3.5 } }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2, mb: 2 }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h5" sx={{ fontWeight: 900, wordBreak: 'break-all' }}>
                  #{order.orderNumber}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Placed {formatDateTime(order.orderedAt)}
                </Typography>
              </Box>
              <OrderStatusBadge status={order.status} />
            </Box>

            {isPending && (
              <Alert
                severity="warning"
                sx={{ mb: 2, borderRadius: 2 }}
                action={
                  <Button color="inherit" variant="outlined" size="small" disabled={paying} onClick={handlePay}>
                    {paying ? 'Opening…' : `Pay ${formatINR(order.grandTotal)}`}
                  </Button>
                }
              >
                Waiting for payment. Pay by {formatTime(payBy)} or the order is cancelled automatically.
              </Alert>
            )}

            {isCancelled ? (
              <Alert severity="error" sx={{ my: 2, borderRadius: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                  This order was cancelled {order.cancelledAt ? `at ${formatDateTime(order.cancelledAt)}` : ''}
                </Typography>
                <Typography variant="body2">Reason: {order.cancelReason || 'Not given'}</Typography>
                {refund && (
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    {refund.status === 'REFUNDED'
                      ? `Your payment of ${formatINR(refund.amount)} has been refunded.`
                      : `Your payment of ${formatINR(refund.amount)} will be refunded to the original payment method.`}
                  </Typography>
                )}
              </Alert>
            ) : (
              <Box sx={{ my: 3, overflowX: 'auto' }}>
                <Stepper activeStep={STEP_OF[order.status] ?? 0} alternativeLabel sx={{ minWidth: 420 }}>
                  {STEPS.map((label, index) => (
                    <Step key={label}>
                      <StepLabel optional={<Typography variant="caption" color="text.secondary">{stepCaption(index, order)}</Typography>}>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>
                          {label}
                        </Typography>
                      </StepLabel>
                    </Step>
                  ))}
                </Stepper>
              </Box>
            )}

            {canCancel && (
              <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid', borderTopColor: 'divider', display: 'flex', justifyContent: 'flex-end' }}>
                <Button color="error" variant="outlined" size="small" onClick={() => setCancelOpen(true)}>
                  Cancel order
                </Button>
              </Box>
            )}
          </CardContent>
        </Card>

        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', p: { xs: 2, sm: 3 } }}>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                Items
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {order.items?.map((item) => (
                  <Box key={item.menuItemId} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                        {item.itemName} × {item.quantity}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatINR(item.unitPrice)} each
                      </Typography>
                    </Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}>
                      {formatINR(item.lineTotal)}
                    </Typography>
                  </Box>
                ))}
              </Box>

              <Divider sx={{ my: 2.5 }} />
              <Row label="Subtotal" value={formatINR(order.subtotal)} />
              <Row
                label="Delivery"
                value={Number(order.deliveryCharge) === 0 ? 'FREE' : formatINR(order.deliveryCharge)}
                highlight={Number(order.deliveryCharge) === 0}
              />
              <Row label="GST" value={formatINR(order.taxAmount)} />
              <Divider sx={{ my: 1.5 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 900 }}>
                  Grand total
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 900 }}>
                  {formatINR(order.grandTotal)}
                </Typography>
              </Box>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 5 }}>
            <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', p: { xs: 2, sm: 3 }, mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5 }}>
                Delivery address
              </Typography>
              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                {order.deliveryAddress?.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, lineHeight: 1.5 }}>
                {order.deliveryAddress?.street}, {order.deliveryAddress?.city}, {order.deliveryAddress?.state} -{' '}
                {order.deliveryAddress?.pincode}
              </Typography>
              {order.deliveryAddress?.landmark && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Landmark: {order.deliveryAddress.landmark}
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                Phone: {order.deliveryAddress?.phone}
              </Typography>
            </Card>

            <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', p: { xs: 2, sm: 3 } }}>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5 }}>
                Payment
              </Typography>
              <Row label="Method" value="Online (Razorpay)" />
              {order.payments?.length ? (
                order.payments.map((p) => (
                  <Box
                    key={p.id}
                    sx={{ display: 'flex', justifyContent: 'space-between', mt: 1, pt: 1, borderTop: '1px dashed', borderTopColor: 'divider' }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      {PAYMENT_STATUS_LABELS[p.status] || p.status}
                      {p.paidAt ? ` · ${formatDateTime(p.paidAt)}` : ''}
                    </Typography>
                    <Typography variant="caption" sx={{ fontWeight: 700 }}>
                      {formatINR(p.amount)}
                    </Typography>
                  </Box>
                ))
              ) : (
                <Typography variant="caption" color="text.secondary">
                  No payment yet.
                </Typography>
              )}
            </Card>
          </Grid>
        </Grid>

        <Dialog open={cancelOpen} onClose={() => setCancelOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ fontWeight: 800 }}>Cancel order #{order.orderNumber}?</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {order.payments?.some((p) => p.status === 'SUCCESS')
                ? 'Your payment will be refunded to the original payment method.'
                : 'You have not been charged for this order.'}
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Reason (optional)"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 200 } }}
            />
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setCancelOpen(false)}>Keep order</Button>
            <Button color="error" variant="contained" disabled={cancelling} onClick={handleCancel}>
              {cancelling ? 'Cancelling…' : 'Cancel order'}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </PageTransition>
  )
}

function Row({ label, value, highlight = false }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 700, color: highlight ? 'success.main' : 'inherit' }}>
        {value}
      </Typography>
    </Box>
  )
}
