// Small presentational pieces shared by the admin pages. Colours are theme paths only.
import { Alert, Box, Button, Chip, Typography } from '@mui/material'
import { PAYMENT_STATUS_LABELS, errorMessage } from './adminUtils'

const PAYMENT_STATUS_STYLE = {
  PENDING: { bgcolor: 'brand.warningSoft', color: 'warning.main' },
  SUCCESS: { bgcolor: 'brand.successSoft', color: 'success.main' },
  FAILED: { bgcolor: 'brand.errorSoft', color: 'error.main' },
  REFUND_PENDING: { bgcolor: 'brand.warningSoft', color: 'warning.main' },
  REFUNDED: { bgcolor: 'brand.infoSoft', color: 'info.main' },
}

export function PaymentStatusChip({ status }) {
  const style = PAYMENT_STATUS_STYLE[status] || { bgcolor: 'brand.subtle', color: 'text.secondary' }
  return <Chip label={PAYMENT_STATUS_LABELS[status] || status} size="small" sx={{ ...style, fontWeight: 700 }} />
}

/** Indian veg / non-veg mark: a square outline with a dot. */
export function VegMark({ veg, size = 16 }) {
  const color = veg ? 'success.main' : 'error.main'
  return (
    <Box
      component="span"
      role="img"
      aria-label={veg ? 'Vegetarian' : 'Non-vegetarian'}
      title={veg ? 'Vegetarian' : 'Non-vegetarian'}
      sx={{
        width: size,
        height: size,
        border: '1.5px solid',
        borderColor: color,
        borderRadius: '3px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        verticalAlign: 'middle',
      }}
    >
      <Box sx={{ width: size * 0.46, height: size * 0.46, borderRadius: '50%', bgcolor: color }} />
    </Box>
  )
}

export function AdminPageHeader({ title, subtitle, actions }) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: { xs: 'flex-start', sm: 'center' },
        flexWrap: 'wrap',
        gap: 2,
        mb: 3,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h4" sx={{ fontWeight: 900, fontSize: { xs: '1.6rem', sm: '2.125rem' } }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>{actions}</Box>}
    </Box>
  )
}

/** Error from a failed load, with a retry button. */
export function LoadError({ error, onRetry, fallback = 'Could not load data.' }) {
  return (
    <Alert
      severity="error"
      sx={{ mb: 2 }}
      action={
        onRetry && (
          <Button color="inherit" size="small" onClick={onRetry}>
            Retry
          </Button>
        )
      }
    >
      {errorMessage(error, fallback)}
    </Alert>
  )
}

export function EmptyState({ icon, title, children }) {
  return (
    <Box sx={{ textAlign: 'center', py: { xs: 6, sm: 8 }, px: 2 }}>
      {icon && <Box sx={{ color: 'text.disabled', mb: 1.5, '& svg': { fontSize: 56 } }}>{icon}</Box>}
      <Typography variant="h6" sx={{ fontWeight: 800 }}>
        {title}
      </Typography>
      {children && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {children}
        </Typography>
      )}
    </Box>
  )
}
