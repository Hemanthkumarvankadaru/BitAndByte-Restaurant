// Admin dashboard: today's figures and low stock from GET /api/admin/dashboard, and the revenue chart
// from GET /api/admin/reports/revenue. Every number shown comes from those two endpoints.
import { useCallback, useMemo, useState } from 'react'
import {
  Box,
  Container,
  Typography,
  Card,
  Button,
  CircularProgress,
  LinearProgress,
  ToggleButtonGroup,
  ToggleButton,
  TextField,
  MenuItem,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart'
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import QueryStatsIcon from '@mui/icons-material/QueryStats'
import { Link } from 'react-router-dom'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { adminApi } from '../../api/admin'
import PageTransition from '../../components/PageTransition'
import OrderStatusBadge from '../../components/OrderStatusBadge'
import { AdminPageHeader, LoadError } from './AdminBits'
import {
  ORDER_STATUSES,
  addDays,
  formatDay,
  formatINR,
  storeToday,
  useAdminQuery,
} from './adminUtils'

const PERIODS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]

/** Default range per period, ending today (store time zone). */
function defaultRange(period) {
  const to = storeToday()
  if (period === 'weekly') return { from: addDays(to, -7 * 11), to } // 12 weeks
  if (period === 'monthly') {
    // First day of the month 11 months back: 12 whole months including this one.
    const [y, m] = to.split('-').map(Number)
    const back = y * 12 + (m - 1) - 11
    return { from: `${Math.floor(back / 12)}-${String((back % 12) + 1).padStart(2, '0')}-01`, to }
  }
  return { from: addDays(to, -6), to } // last 7 days
}

const shortDay = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: '2-digit', month: 'short' })
const monthYear = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', month: 'short', year: 'numeric' })

/** Axis label for a bucket. Bucket dates are store-zone days, formatted at noon UTC. */
function bucketLabel(period, bucket) {
  const start = new Date(`${bucket.start}T12:00:00Z`)
  if (period === 'monthly') return monthYear.format(start)
  if (period === 'weekly') return `Wk ${shortDay.format(start)}`
  return shortDay.format(start)
}

function bucketRange(bucket) {
  return bucket.start === bucket.end ? formatDay(bucket.start) : `${formatDay(bucket.start)} – ${formatDay(bucket.end)}`
}

function KpiCard({ label, value, caption, icon, tone = 'brand', loading }) {
  const tones = {
    brand: { bg: 'brand.soft', color: 'brand.accent', border: 'brand.border' },
    info: { bg: 'brand.infoSoft', color: 'info.main', border: 'divider' },
    warning: { bg: 'brand.warningSoft', color: 'warning.main', border: 'divider' },
    error: { bg: 'brand.errorSoft', color: 'error.main', border: 'error.main' },
  }
  const t = tones[tone]
  return (
    <Card
      sx={{
        p: 2.5,
        borderRadius: 3.5,
        border: '1.5px solid',
        borderColor: t.border,
        bgcolor: 'background.paper',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 1.5,
        minHeight: 130,
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
        <Typography
          variant="caption"
          sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.06em', pt: 0.5 }}
        >
          {label}
        </Typography>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: 2.5,
            bgcolor: t.bg,
            color: t.color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
      </Box>
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary', lineHeight: 1.15, mb: 0.5 }}>
          {loading ? <Skeleton width={90} /> : value}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
          {caption}
        </Typography>
      </Box>
    </Card>
  )
}

function RevenueTooltip({ active, payload, period }) {
  if (!active || !payload?.length) return null
  const b = payload[0].payload
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        color: 'text.primary',
        p: 1.5,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: 3,
        minWidth: 180,
      }}
    >
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
        {period === 'daily' ? formatDay(b.start) : bucketRange(b)}
      </Typography>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 0.5 }}>
        <Typography variant="body2">Revenue</Typography>
        <Typography variant="body2" sx={{ fontWeight: 800 }}>
          {formatINR(b.revenue)}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
        <Typography variant="body2">Delivered orders</Typography>
        <Typography variant="body2" sx={{ fontWeight: 800 }}>
          {b.orders}
        </Typography>
      </Box>
    </Box>
  )
}

function RevenueReportCard() {
  const theme = useTheme()
  const [period, setPeriod] = useState('daily')
  const [range, setRange] = useState(() => defaultRange('daily'))
  const [metric, setMetric] = useState('revenue') // 'revenue' | 'orders'
  const [view, setView] = useState('chart') // 'chart' | 'table'

  const rangeError = range.from && range.to && range.from > range.to ? "'From' must be on or before 'To'" : null

  const loadReport = useCallback(() => {
    if (rangeError) return Promise.resolve(null)
    const params = { period }
    if (range.from) params.from = range.from
    if (range.to) params.to = range.to
    return adminApi.getRevenueReport(params)
  }, [period, range, rangeError])
  const { data: report, error, loading, reload } = useAdminQuery(loadReport)

  const handlePeriod = (value) => {
    setPeriod(value)
    setRange(defaultRange(value))
  }

  const buckets = useMemo(
    () =>
      (report?.buckets || []).map((b) => ({
        ...b,
        label: bucketLabel(report.period, b),
        revenue: Number(b.revenue || 0),
        orders: Number(b.orders || 0),
      })),
    [report],
  )
  const hasSales = buckets.some((b) => b.orders > 0)
  const axisColor = theme.palette.text.secondary

  return (
    <Card sx={{ borderRadius: 4, border: '1.5px solid', borderColor: 'divider', p: { xs: 2, sm: 3 }, mb: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
        <QueryStatsIcon sx={{ color: 'brand.accent' }} />
        <Typography variant="h6" sx={{ fontWeight: 900 }}>
          Revenue report
        </Typography>
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Grand total of delivered orders, counted on the delivery day ({report?.timeZone || 'Asia/Kolkata'}).
        Weekly and monthly ranges widen to whole weeks (Mon–Sun) or months.
      </Typography>

      {/* Filters, one row */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2, alignItems: 'flex-start' }}>
        <TextField
          select
          size="small"
          label="Period"
          value={period}
          onChange={(e) => handlePeriod(e.target.value)}
          sx={{ minWidth: 130, flex: { xs: '1 1 100%', sm: '0 0 auto' } }}
        >
          {PERIODS.map((p) => (
            <MenuItem key={p.value} value={p.value}>
              {p.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          type="date"
          label="From"
          value={range.from}
          onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
          error={Boolean(rangeError)}
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{ flex: { xs: '1 1 140px', sm: '0 0 170px' } }}
        />
        <TextField
          size="small"
          type="date"
          label="To"
          value={range.to}
          onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
          error={Boolean(rangeError)}
          helperText={rangeError}
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{ flex: { xs: '1 1 140px', sm: '0 0 170px' } }}
        />
        <Box sx={{ flex: 1 }} />
        <ToggleButtonGroup
          size="small"
          exclusive
          value={metric}
          onChange={(_, v) => v && setMetric(v)}
          aria-label="Chart measure"
        >
          <ToggleButton value="revenue" sx={{ fontWeight: 700, textTransform: 'none' }}>
            Revenue
          </ToggleButton>
          <ToggleButton value="orders" sx={{ fontWeight: 700, textTransform: 'none' }}>
            Orders
          </ToggleButton>
        </ToggleButtonGroup>
        <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setView(v)} aria-label="View">
          <ToggleButton value="chart" sx={{ fontWeight: 700, textTransform: 'none' }}>
            Chart
          </ToggleButton>
          <ToggleButton value="table" sx={{ fontWeight: 700, textTransform: 'none' }}>
            Table
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {error && <LoadError error={error} onRetry={reload} fallback="Could not load the revenue report." />}

      {/* Report totals */}
      {report && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: { xs: 2, sm: 4 },
            p: 1.5,
            mb: 2,
            borderRadius: 2,
            bgcolor: 'brand.subtle',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
              Total revenue
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>
              {formatINR(report.totalRevenue)}
            </Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
              Delivered orders
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>
              {report.totalOrders}
            </Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
              Range
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, mt: 0.5 }}>
              {formatDay(report.from)} – {formatDay(report.to)}
            </Typography>
          </Box>
        </Box>
      )}

      <Box sx={{ position: 'relative' }}>
        {loading && report && <LinearProgress sx={{ position: 'absolute', top: 0, left: 0, right: 0 }} />}
        {loading && !report && !error ? (
          <Box sx={{ height: 320, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CircularProgress />
          </Box>
        ) : !report ? null : !hasSales ? (
          <Box sx={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            <Typography color="text.secondary">No delivered orders in this range.</Typography>
          </Box>
        ) : view === 'chart' ? (
          <Box sx={{ width: '100%', height: { xs: 260, sm: 320 } }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={buckets} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={theme.palette.divider} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisColor, fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: theme.palette.divider }}
                  interval="preserveStartEnd"
                  minTickGap={12}
                />
                <YAxis
                  tick={{ fill: axisColor, fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={metric === 'revenue'}
                  width={metric === 'revenue' ? 64 : 36}
                  tickFormatter={(v) =>
                    metric === 'revenue' ? `₹${Intl.NumberFormat('en-IN', { notation: 'compact' }).format(v)}` : v
                  }
                />
                <Tooltip
                  cursor={{ fill: theme.palette.action.hover }}
                  content={<RevenueTooltip period={report.period} />}
                />
                <Bar
                  dataKey={metric}
                  name={metric === 'revenue' ? 'Revenue' : 'Delivered orders'}
                  fill={metric === 'revenue' ? theme.palette.primary.main : theme.palette.info.main}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        ) : (
          <TableContainer sx={{ maxHeight: 360 }}>
            <Table size="small" stickyHeader sx={{ minWidth: 360 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 800 }}>Period</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800 }}>
                    Delivered orders
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800 }}>
                    Revenue
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {buckets.map((b) => (
                  <TableRow key={b.start}>
                    <TableCell>{report.period === 'daily' ? formatDay(b.start) : bucketRange(b)}</TableCell>
                    <TableCell align="right">{b.orders}</TableCell>
                    <TableCell align="right">{formatINR(b.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Box>
    </Card>
  )
}

export default function AdminDashboard() {
  const { data: stats, error, loading, reload } = useAdminQuery(adminApi.getDashboard)
  const lowStock = stats?.lowStockItems || []
  const totalOrders = stats ? ORDER_STATUSES.reduce((sum, s) => sum + Number(stats.ordersByStatus?.[s] || 0), 0) : 0

  return (
    <PageTransition>
      <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 }, px: { xs: 2, sm: 3 } }}>
        <AdminPageHeader
          title="Dashboard"
          subtitle={
            stats ? `Today is ${formatDay(stats.date)} (${stats.timeZone})` : "Today's orders, revenue and stock"
          }
          actions={
            <>
              <Button component={Link} to="/admin/menu" variant="outlined" startIcon={<RestaurantMenuIcon />}>
                Menu
              </Button>
              <Button component={Link} to="/admin/orders" variant="contained" startIcon={<ReceiptLongIcon />}>
                Orders
              </Button>
            </>
          }
        />

        {error && <LoadError error={error} onRetry={reload} fallback="Could not load the dashboard." />}

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
            gap: { xs: 2, md: 3 },
            mb: 4,
          }}
        >
          <KpiCard
            label="Today's revenue"
            value={formatINR(stats?.todayRevenue)}
            caption={`${stats?.todayDelivered ?? 0} delivered today`}
            icon={<TrendingUpIcon />}
            tone="brand"
            loading={loading && !stats}
          />
          <KpiCard
            label="Today's orders"
            value={stats?.todayOrders ?? 0}
            caption="Placed today, any status"
            icon={<ShoppingCartIcon />}
            tone="info"
            loading={loading && !stats}
          />
          <KpiCard
            label="Open orders"
            value={stats?.pendingOrders ?? 0}
            caption="Awaiting payment, confirmed, preparing or out for delivery"
            icon={<HourglassEmptyIcon />}
            tone="warning"
            loading={loading && !stats}
          />
          <KpiCard
            label="Low stock"
            value={lowStock.length}
            caption={stats ? `Dishes with ${stats.lowStockThreshold} or fewer left` : 'Dishes running low'}
            icon={<WarningAmberIcon />}
            tone={lowStock.length > 0 ? 'error' : 'info'}
            loading={loading && !stats}
          />
        </Box>

        <RevenueReportCard />

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: { xs: 2, md: 3 } }}>
          {/* Orders by status */}
          <Card sx={{ borderRadius: 3.5, border: '1.5px solid', borderColor: 'divider', p: { xs: 2, sm: 3 } }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>
              Orders by status
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              All time, {totalOrders} orders
            </Typography>
            {loading && !stats ? (
              <Skeleton variant="rectangular" height={180} />
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                {ORDER_STATUSES.map((s) => {
                  const count = Number(stats?.ordersByStatus?.[s] || 0)
                  const pct = totalOrders ? (count / totalOrders) * 100 : 0
                  return (
                    <Box
                      key={s}
                      component={Link}
                      to={`/admin/orders?status=${s}`}
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: '140px 1fr 48px',
                        alignItems: 'center',
                        gap: 1.5,
                        color: 'text.primary',
                        textDecoration: 'none',
                        borderRadius: 1,
                        '&:hover': { bgcolor: 'action.hover' },
                      }}
                    >
                      <Box>
                        <OrderStatusBadge status={s} />
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={pct}
                        aria-label={`${s} share`}
                        sx={{
                          height: 8,
                          borderRadius: 4,
                          bgcolor: 'brand.subtle',
                          '& .MuiLinearProgress-bar': { bgcolor: 'text.secondary', borderRadius: 4 },
                        }}
                      />
                      <Typography variant="body2" sx={{ fontWeight: 800, textAlign: 'right' }}>
                        {count}
                      </Typography>
                    </Box>
                  )
                })}
              </Box>
            )}
          </Card>

          {/* Low stock */}
          <Card
            sx={{
              borderRadius: 3.5,
              border: '1.5px solid',
              borderColor: lowStock.length ? 'error.main' : 'divider',
              p: { xs: 2, sm: 3 },
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>
              Low stock
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {stats ? `Live dishes with ${stats.lowStockThreshold} or fewer in stock, lowest first` : 'Dishes running low'}
            </Typography>
            {loading && !stats ? (
              <Skeleton variant="rectangular" height={180} />
            ) : lowStock.length === 0 ? (
              <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                All dishes are well stocked.
              </Typography>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {lowStock.map((item) => (
                  <Box
                    key={item.id}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: item.stockQuantity === 0 ? 'brand.errorSoft' : 'brand.warningSoft',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800 }} noWrap>
                        {item.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {item.categoryName}
                        {!item.available && ' · switched off'}
                      </Typography>
                    </Box>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 900, color: item.stockQuantity === 0 ? 'error.main' : 'warning.main', flexShrink: 0 }}
                    >
                      {item.stockQuantity === 0 ? 'Out of stock' : `${item.stockQuantity} left`}
                    </Typography>
                  </Box>
                ))}
                <Button component={Link} to="/admin/menu?sort=stockQuantity,asc" size="small" sx={{ alignSelf: 'flex-start', mt: 1 }}>
                  Restock in Menu
                </Button>
              </Box>
            )}
          </Card>
        </Box>
      </Container>
    </PageTransition>
  )
}
