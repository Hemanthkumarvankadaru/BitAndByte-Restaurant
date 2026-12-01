// Order detail for the admin, loaded from GET /api/admin/orders/{id}. Status buttons come only from
// the response's allowedNextStatuses; cancelling asks for a reason first.
import { useCallback, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import CloseIcon from '@mui/icons-material/Close'
import toast from 'react-hot-toast'
import { adminApi } from '../../api/admin'
import OrderStatusBadge from '../../components/OrderStatusBadge'
import { LoadError, PaymentStatusChip, VegMark } from './AdminBits'
import {
  ORDER_ACTION_LABEL,
  ORDER_STATUS_LABELS,
  errorMessage,
  fieldErrorMap,
  formatDateTime,
  formatINR,
  paymentMethodLabel,
  useAdminQuery,
} from './adminUtils'

const ACTION_COLOR = {
  CONFIRMED: 'info',
  PREPARING: 'warning',
  OUT_FOR_DELIVERY: 'info',
  DELIVERED: 'success',
  CANCELLED: 'error',
}

const REASON_MAX = 255

function Section({ title, children }) {
  return (
    <Box sx={{ mb: 2.5 }}>
      <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', lineHeight: 2 }}>
        {title}
      </Typography>
      {children}
    </Box>
  )
}

function TotalRow({ label, value, strong }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.25 }}>
      <Typography variant="body2" sx={{ fontWeight: strong ? 900 : 500 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: strong ? 900 : 700 }}>
        {value}
      </Typography>
    </Box>
  )
}

function CancelReasonDialog({ open, orderNumber, busy, error, onClose, onConfirm }) {
  const [reason, setReason] = useState('')
  const fieldError = fieldErrorMap(error).reason
  const trimmed = reason.trim()
  const tooLong = trimmed.length > REASON_MAX

  return (
    <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ transition: { onExited: () => setReason('') } }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (trimmed && !tooLong) onConfirm(trimmed)
        }}
      >
        <DialogTitle sx={{ fontWeight: 900 }}>Cancel order {orderNumber}?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Stock goes back to the menu. The customer sees this reason.
          </Typography>
          {error && !fieldError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorMessage(error, 'Could not cancel the order.')}
            </Alert>
          )}
          <TextField
            autoFocus
            fullWidth
            required
            multiline
            minRows={2}
            label="Reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            error={Boolean(fieldError) || tooLong}
            helperText={fieldError || `${trimmed.length}/${REASON_MAX}`}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} disabled={busy}>
            Keep order
          </Button>
          <Button type="submit" variant="contained" color="error" disabled={busy || !trimmed || tooLong}>
            {busy ? <CircularProgress size={20} color="inherit" /> : 'Cancel order'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default function AdminOrderDetailDialog({ orderId, open, onClose, onChanged }) {
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))

  const loadOrder = useCallback(() => (orderId ? adminApi.getOrder(orderId) : Promise.resolve(null)), [orderId])
  const { data: order, error, loading, reload } = useAdminQuery(loadOrder)

  const [busyStatus, setBusyStatus] = useState(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelError, setCancelError] = useState(null)

  const changeStatus = async (status, reason) => {
    setBusyStatus(status)
    try {
      await adminApi.updateOrderStatus(order.id, status, reason)
      toast.success(`Order ${order.orderNumber}: ${ORDER_STATUS_LABELS[status] || status}`)
      setCancelOpen(false)
      reload()
      onChanged?.()
    } catch (err) {
      if (status === 'CANCELLED') {
        setCancelError(err)
      } else {
        toast.error(errorMessage(err, 'Status update not allowed'))
      }
      // The order may have moved on in the kitchen; show its current state and buttons.
      reload()
    } finally {
      setBusyStatus(null)
    }
  }

  const address = order?.deliveryAddress
  const nextStatuses = order?.allowedNextStatuses || []
  const showing = order && order.id === orderId

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth fullScreen={fullScreen}>
      <DialogTitle sx={{ fontWeight: 900, pr: 6 }}>
        {showing ? `Order ${order.orderNumber}` : 'Order'}
        <IconButton aria-label="Close" onClick={onClose} sx={{ position: 'absolute', right: 12, top: 12 }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      {loading && showing && <LinearProgress />}
      <DialogContent dividers>
        {error && <LoadError error={error} onRetry={reload} fallback="Could not load this order." />}
        {!showing && !error && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        )}
        {showing && (
          <>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5, mb: 2 }}>
              <OrderStatusBadge status={order.status} size="medium" />
              <Typography variant="body2" color="text.secondary">
                Placed {formatDateTime(order.orderedAt)}
              </Typography>
              {order.deliveredAt && (
                <Typography variant="body2" color="success.main" sx={{ fontWeight: 700 }}>
                  Delivered {formatDateTime(order.deliveredAt)}
                </Typography>
              )}
              {order.cancelledAt && (
                <Typography variant="body2" color="error.main" sx={{ fontWeight: 700 }}>
                  Cancelled {formatDateTime(order.cancelledAt)}
                </Typography>
              )}
            </Box>
            {order.cancelReason && (
              <Alert severity="error" variant="outlined" sx={{ mb: 2 }}>
                Cancel reason: {order.cancelReason}
              </Alert>
            )}

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 3 }}>
              <Section title="Customer">
                {order.customer ? (
                  <>
                    <Typography variant="body2" sx={{ fontWeight: 800 }}>
                      {order.customer.username}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-all' }}>
                      {order.customer.email}
                    </Typography>
                    {order.customer.phone && (
                      <Typography variant="body2" color="text.secondary">
                        {order.customer.phone}
                      </Typography>
                    )}
                  </>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    —
                  </Typography>
                )}
              </Section>
              <Section title="Deliver to">
                {address ? (
                  <>
                    <Typography variant="body2" sx={{ fontWeight: 800 }}>
                      {address.name} · {address.phone}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {address.street}
                      {address.landmark ? `, near ${address.landmark}` : ''}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {[address.city, address.state].filter(Boolean).join(', ')} {address.pincode}
                    </Typography>
                  </>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    —
                  </Typography>
                )}
              </Section>
            </Box>

            <Section title="Items">
              <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                <Table size="small" sx={{ minWidth: 420 }}>
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'brand.softer' }}>
                      <TableCell sx={{ fontWeight: 800 }}>Dish</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800 }}>
                        Qty
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800 }}>
                        Price
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800 }}>
                        Total
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {order.items?.map((it, i) => (
                      <TableRow key={`${it.menuItemId}-${i}`}>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <VegMark veg={it.veg} size={14} />
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                              {it.itemName}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="right">{it.quantity}</TableCell>
                        <TableCell align="right">{formatINR(it.unitPrice)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          {formatINR(it.lineTotal)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <Box sx={{ ml: 'auto', mt: 1.5, maxWidth: 280 }}>
                <TotalRow label="Subtotal" value={formatINR(order.subtotal)} />
                <TotalRow label="Tax" value={formatINR(order.taxAmount)} />
                <TotalRow label="Delivery" value={formatINR(order.deliveryCharge)} />
                <Divider sx={{ my: 0.5 }} />
                <TotalRow label="Grand total" value={formatINR(order.grandTotal)} strong />
              </Box>
            </Section>

            <Section title={`Payments (${paymentMethodLabel(order.paymentMethod)})`}>
              {order.payments?.length ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {order.payments.map((p) => (
                    <Box
                      key={p.id}
                      sx={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 1.5,
                        p: 1.25,
                        borderRadius: 2,
                        bgcolor: 'brand.subtle',
                        border: '1px solid',
                        borderColor: 'divider',
                      }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 800 }}>
                        {paymentMethodLabel(p.method)}
                      </Typography>
                      <PaymentStatusChip status={p.status} />
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        {formatINR(p.amount)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ ml: { sm: 'auto' } }}>
                        {p.paidAt ? `Paid ${formatDateTime(p.paidAt)}` : 'Not paid'}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No payment attempts yet.
                </Typography>
              )}
            </Section>
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, flexWrap: 'wrap', gap: 1 }}>
        {showing && nextStatuses.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ mr: 'auto' }}>
            {order.status === 'PENDING'
              ? 'Waiting for the online payment. The order confirms itself when it is paid.'
              : 'No further status changes for this order.'}
          </Typography>
        )}
        {showing &&
          nextStatuses.map((s) => (
            <Button
              key={s}
              variant={s === 'CANCELLED' ? 'outlined' : 'contained'}
              color={ACTION_COLOR[s] || 'primary'}
              disabled={Boolean(busyStatus) || loading}
              onClick={() => {
                if (s === 'CANCELLED') {
                  setCancelError(null)
                  setCancelOpen(true)
                } else {
                  changeStatus(s)
                }
              }}
              sx={{ fontWeight: 800 }}
            >
              {busyStatus === s ? <CircularProgress size={20} color="inherit" /> : ORDER_ACTION_LABEL[s] || s}
            </Button>
          ))}
        <Button onClick={onClose}>Close</Button>
      </DialogActions>

      <CancelReasonDialog
        open={cancelOpen}
        orderNumber={order?.orderNumber}
        busy={busyStatus === 'CANCELLED'}
        error={cancelError}
        onClose={() => setCancelOpen(false)}
        onConfirm={(reason) => changeStatus('CANCELLED', reason)}
      />
    </Dialog>
  )
}
