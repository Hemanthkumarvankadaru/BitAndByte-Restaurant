import { Chip } from '@mui/material'
import { ORDER_STATUS_LABELS } from '../utils/format'

// Theme tokens, so the badge reads well in light and dark mode.
const STYLES = {
  PENDING: { bgcolor: 'brand.soft', color: 'brand.accent' },
  CONFIRMED: { bgcolor: 'brand.infoSoft', color: 'info.main' },
  PREPARING: { bgcolor: 'brand.warningSoft', color: 'warning.main' },
  OUT_FOR_DELIVERY: { bgcolor: 'brand.successSoft', color: 'success.main' },
  DELIVERED: { bgcolor: 'brand.successSoft', color: 'success.main' },
  CANCELLED: { bgcolor: 'brand.errorSoft', color: 'error.main' },
}

/** Coloured chip for an order status. */
export default function OrderStatusBadge({ status, size = 'small' }) {
  const style = STYLES[status] || { bgcolor: 'brand.subtle', color: 'text.secondary' }
  return (
    <Chip
      label={ORDER_STATUS_LABELS[status] || status}
      size={size}
      sx={{ ...style, fontWeight: 800, fontSize: '0.75rem' }}
    />
  )
}
