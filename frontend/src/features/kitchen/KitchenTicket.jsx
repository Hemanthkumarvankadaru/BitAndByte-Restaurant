import { Box, Button, Card, CardContent, Chip, CircularProgress, Typography } from '@mui/material'
import OutdoorGrillIcon from '@mui/icons-material/OutdoorGrill'
import LocalShippingIcon from '@mui/icons-material/LocalShipping'
import AccessTimeFilledIcon from '@mui/icons-material/AccessTimeFilled'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import {
  COOKING_TARGET_SECONDS,
  LONG_WAIT_SECONDS,
  actionFor,
  formatTime,
  formatTimer,
  formatWait,
  isPaid,
  secondsBetween,
} from './kitchenUtils'

const ACTION_ICONS = {
  PREPARING: <OutdoorGrillIcon />,
  OUT_FOR_DELIVERY: <LocalShippingIcon />,
}

function VegMark({ veg }) {
  const color = veg ? 'success.main' : 'error.main'
  return (
    <Box
      role="img"
      aria-label={veg ? 'Veg' : 'Non-veg'}
      sx={{
        width: 14,
        height: 14,
        borderRadius: '3px',
        border: '1.5px solid',
        borderColor: color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: color }} />
    </Box>
  )
}

function CookTimer({ cookStartedAt, now }) {
  if (!cookStartedAt) return null
  const elapsed = secondsBetween(cookStartedAt, now)
  const overdue = elapsed > COOKING_TARGET_SECONDS
  const remaining = COOKING_TARGET_SECONDS - elapsed
  let tone = { bgcolor: 'brand.successSoft', color: 'success.main' }
  if (overdue) tone = { bgcolor: 'brand.errorSoft', color: 'error.main' }
  else if (remaining <= 60) tone = { bgcolor: 'brand.warningSoft', color: 'warning.main' }

  return (
    <Box
      aria-label={overdue ? 'Cooking time overdue' : 'Cooking time left'}
      sx={{
        ...tone,
        px: 1.5,
        py: 0.5,
        borderRadius: 3,
        border: '1.5px solid currentColor',
        display: 'flex',
        alignItems: 'center',
        gap: 0.75,
        flexShrink: 0,
      }}
    >
      <AccessTimeFilledIcon sx={{ fontSize: 18 }} />
      <Typography component="span" sx={{ fontWeight: 900, fontFamily: 'monospace', fontSize: '1.05rem' }}>
        {overdue ? `+${formatTimer(elapsed - COOKING_TARGET_SECONDS)} late` : formatTimer(remaining)}
      </Typography>
    </Box>
  )
}

/** One kitchen ticket. Buttons come from the server's `allowedNextStatuses`. */
export default function KitchenTicket({ order, now, cookStartedAt, pendingTarget, onMove }) {
  const orderedMs = order.orderedAt ? Date.parse(order.orderedAt) : NaN
  const waited = secondsBetween(orderedMs, now)
  const longWait = waited >= LONG_WAIT_SECONDS
  const cooking = order.status === 'PREPARING'
  const overdue = cooking && cookStartedAt && secondsBetween(cookStartedAt, now) > COOKING_TARGET_SECONDS
  const nextStatuses = order.allowedNextStatuses ?? []
  const busy = Boolean(pendingTarget)
  const recipient = order.deliveryAddress?.name

  return (
    <Card
      sx={{
        borderRadius: 3,
        border: '2px solid',
        borderColor: overdue ? 'error.main' : cooking ? 'info.main' : 'divider',
        bgcolor: overdue ? 'brand.errorSoft' : 'background.paper',
        color: 'text.primary',
        opacity: busy ? 0.75 : 1,
      }}
    >
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
        {/* Header: order number, recipient, times */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, flexWrap: 'wrap' }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              component="h3"
              sx={{
                fontWeight: 900,
                fontFamily: 'monospace',
                fontSize: { xs: '1rem', sm: '1.2rem' },
                color: 'text.primary',
                wordBreak: 'break-all',
              }}
            >
              #{order.orderNumber}
            </Typography>
            {recipient && (
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                For {recipient}
              </Typography>
            )}
            <Typography variant="caption" sx={{ color: longWait ? 'error.main' : 'text.secondary', fontWeight: 700 }}>
              Ordered {formatTime(order.orderedAt)} · waiting {formatWait(waited)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            {isPaid(order) && (
              <Chip
                label="Paid"
                size="small"
                sx={{ bgcolor: 'brand.successSoft', color: 'success.main', fontWeight: 800 }}
              />
            )}
            {cooking && <CookTimer cookStartedAt={cookStartedAt} now={now} />}
          </Box>
        </Box>

        {/* Items */}
        <Box
          component="ul"
          sx={{
            listStyle: 'none',
            m: 0,
            my: 2,
            p: 1.5,
            bgcolor: 'brand.subtle',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          {(order.items ?? []).map((item, idx) => (
            <Box
              component="li"
              key={`${item.menuItemId ?? 'item'}-${idx}`}
              sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                <VegMark veg={item.veg} />
                <Typography variant="body2" sx={{ fontWeight: 800, color: 'text.primary', overflowWrap: 'anywhere' }}>
                  {item.itemName}
                </Typography>
              </Box>
              <Typography
                variant="body2"
                sx={{
                  flexShrink: 0,
                  bgcolor: cooking ? 'info.main' : 'primary.main',
                  color: cooking ? 'info.contrastText' : 'brand.onYellow',
                  px: 1.2,
                  py: 0.3,
                  borderRadius: 1.5,
                  fontWeight: 900,
                }}
              >
                × {item.quantity}
              </Typography>
            </Box>
          ))}
        </Box>

        {/* Actions from allowedNextStatuses */}
        {nextStatuses.length === 0 ? (
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            No kitchen action available for this ticket.
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {nextStatuses.map((target) => {
              const action = actionFor(target)
              const sending = pendingTarget === target
              return (
                <Button
                  key={target}
                  fullWidth
                  variant="contained"
                  color={action.color}
                  size="large"
                  disabled={busy}
                  startIcon={sending ? <CircularProgress size={18} color="inherit" /> : ACTION_ICONS[target]}
                  endIcon={sending ? null : <ArrowForwardIcon />}
                  onClick={() => onMove(order, target)}
                  sx={{ fontWeight: 900, py: 1.2, px: 2 }}
                >
                  {sending ? 'Updating...' : action.label}
                </Button>
              )
            })}
          </Box>
        )}
      </CardContent>
    </Card>
  )
}
