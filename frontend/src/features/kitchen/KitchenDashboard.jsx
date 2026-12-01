import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Container,
  FormControlLabel,
  IconButton,
  Switch,
  Tooltip,
  Typography,
} from '@mui/material'
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu'
import OutdoorGrillIcon from '@mui/icons-material/OutdoorGrill'
import SyncIcon from '@mui/icons-material/Sync'
import AccessTimeFilledIcon from '@mui/icons-material/AccessTimeFilled'
import PageTransition from '../../components/PageTransition'
import { useAuth } from '../../hooks/useAuth'
import KitchenTicket from './KitchenTicket'
import { useKitchenTickets } from './useKitchenTickets'
import { COOKING_TARGET_SECONDS, POLL_MS, formatClock } from './kitchenUtils'

// Fixed "kitchen screen" header colours (always dark, in light and dark mode).
const KDS = {
  surface: '#1A1A1A',
  raised: '#2A2A2A',
  raisedHover: '#333333',
  text: '#FFFFFF',
  muted: '#BDBDBD',
  yellow: '#FFC107',
}

const TARGET_MIN = Math.round(COOKING_TARGET_SECONDS / 60)

function CountChip({ label, count, activeBg, activeColor }) {
  const active = count > 0
  return (
    <Chip
      label={`${label}: ${count}`}
      sx={{
        bgcolor: active ? activeBg : KDS.raised,
        color: active ? activeColor : KDS.muted,
        fontWeight: 900,
        fontSize: '0.85rem',
      }}
    />
  )
}

function ColumnHeader({ icon, title, count, tone }) {
  const tones = {
    incoming: { bg: 'brand.soft', border: 'brand.border', icon: 'brand.accent', chipBg: 'primary.main', chipText: 'brand.onYellow' },
    cooking: { bg: 'brand.infoSoft', border: 'info.main', icon: 'info.main', chipBg: 'info.main', chipText: 'info.contrastText' },
  }[tone]
  return (
    <Card
      sx={{
        p: 2,
        mb: 2,
        borderRadius: 2.5,
        bgcolor: tones.bg,
        border: '2px solid',
        borderColor: tones.border,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 1,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, minWidth: 0, color: tones.icon }}>
        {icon}
        <Typography component="h2" sx={{ fontWeight: 900, color: 'text.primary', fontSize: { xs: '1rem', sm: '1.2rem' } }}>
          {title}
        </Typography>
      </Box>
      <Chip label={count} size="small" sx={{ bgcolor: tones.chipBg, color: tones.chipText, fontWeight: 900 }} />
    </Card>
  )
}

function EmptyColumn({ title, hint }) {
  return (
    <Card
      sx={{
        p: { xs: 3, sm: 4 },
        textAlign: 'center',
        borderRadius: 3,
        bgcolor: 'background.paper',
        border: '1px dashed',
        borderColor: 'divider',
      }}
    >
      <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 700 }}>
        {title}
      </Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {hint}
      </Typography>
    </Card>
  )
}

export default function KitchenDashboard() {
  const { user } = useAuth()
  const [autoAdvance, setAutoAdvance] = useState(false)
  const { orders, phase, syncFailed, isRefreshing, pending, cookStarts, now, move, refresh } = useKitchenTickets({
    autoAdvance,
  })

  const incoming = orders.filter((o) => o.status === 'CONFIRMED')
  const cooking = orders.filter((o) => o.status === 'PREPARING')

  if (phase === 'loading') {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}>
        <CircularProgress sx={{ color: 'primary.main' }} />
      </Box>
    )
  }

  if (phase === 'error') {
    return (
      <Container maxWidth="sm" sx={{ py: 6 }}>
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={refresh}>
              Retry
            </Button>
          }
        >
          Could not load kitchen tickets.
        </Alert>
      </Container>
    )
  }

  const renderTicket = (order) => (
    <KitchenTicket
      key={order.id}
      order={order}
      now={now}
      cookStartedAt={cookStarts[order.id]}
      pendingTarget={pending[order.id]}
      onMove={move}
    />
  )

  return (
    <PageTransition>
      <Box sx={{ bgcolor: 'background.default', minHeight: '90vh', py: { xs: 2, md: 3 } }}>
        <Container maxWidth="xl" sx={{ px: { xs: 1.5, sm: 2, md: 4 } }}>
          {/* Header bar: intentionally dark kitchen-screen look */}
          <Card
            sx={{
              p: { xs: 2, sm: 2.5 },
              mb: 3,
              borderRadius: 3.5,
              bgcolor: KDS.surface,
              color: KDS.text,
              border: '2px solid',
              borderColor: 'primary.main',
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    flexShrink: 0,
                    borderRadius: '12px',
                    bgcolor: 'primary.main',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'brand.onYellow',
                  }}
                >
                  <OutdoorGrillIcon sx={{ fontSize: 28 }} />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    component="h1"
                    sx={{ fontWeight: 900, color: KDS.text, letterSpacing: '-0.02em', fontSize: { xs: '1.15rem', sm: '1.5rem' } }}
                  >
                    Kitchen Display{' '}
                    <Box component="span" sx={{ color: KDS.yellow }}>
                      (KDS)
                    </Box>
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.3, flexWrap: 'wrap' }}>
                    <AccessTimeFilledIcon sx={{ fontSize: 16, color: KDS.yellow }} />
                    <Typography variant="caption" sx={{ color: KDS.muted, fontWeight: 700, fontSize: '0.82rem' }}>
                      {formatClock(now)} IST
                    </Typography>
                    {user?.username && (
                      <Typography variant="caption" sx={{ color: KDS.muted }}>
                        · {user.username}
                      </Typography>
                    )}
                  </Box>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <CountChip label="Incoming" count={incoming.length} activeBg="#FFE082" activeColor="#000000" />
                <CountChip label="Cooking" count={cooking.length} activeBg="#BBDEFB" activeColor="#0D47A1" />
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <FormControlLabel
                  control={
                    <Switch checked={autoAdvance} onChange={(e) => setAutoAdvance(e.target.checked)} color="warning" />
                  }
                  label={
                    <Typography variant="body2" sx={{ color: KDS.text, fontWeight: 700 }}>
                      Auto-dispatch after {TARGET_MIN} min
                    </Typography>
                  }
                  sx={{ mr: 0 }}
                />
                <Tooltip title={`Live sync every ${POLL_MS / 1000}s while this tab is visible. Tap to refresh now.`}>
                  <IconButton
                    aria-label="Refresh tickets"
                    onClick={refresh}
                    sx={{
                      bgcolor: KDS.raised,
                      color: KDS.yellow,
                      '&:hover': { bgcolor: KDS.raisedHover },
                      '@keyframes kdsSpin': { from: { transform: 'rotate(0deg)' }, to: { transform: 'rotate(360deg)' } },
                      '& svg': { animation: isRefreshing ? 'kdsSpin 0.9s linear infinite' : 'none' },
                    }}
                  >
                    <SyncIcon />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
          </Card>

          {syncFailed && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Live sync failed. Showing the last tickets we received; retrying automatically.
            </Alert>
          )}

          {/* Two-column board */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 3 }}>
            <Box component="section" aria-label="Incoming orders">
              <ColumnHeader
                icon={<RestaurantMenuIcon />}
                title="1. Incoming"
                count={incoming.length}
                tone="incoming"
              />
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {incoming.length === 0 ? (
                  <EmptyColumn title="Kitchen queue is clear" hint="New paid orders appear here automatically." />
                ) : (
                  incoming.map(renderTicket)
                )}
              </Box>
            </Box>

            <Box component="section" aria-label="Cooking in progress">
              <ColumnHeader
                icon={<OutdoorGrillIcon />}
                title={`2. Cooking (${TARGET_MIN}-min target)`}
                count={cooking.length}
                tone="cooking"
              />
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {cooking.length === 0 ? (
                  <EmptyColumn title="Nothing on the stove" hint='Tap "Start cooking" on an incoming ticket.' />
                ) : (
                  cooking.map(renderTicket)
                )}
              </Box>
            </Box>
          </Box>
        </Container>
      </Box>
    </PageTransition>
  )
}
