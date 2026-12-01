// Admin order list: server-side filters (status, from/to day, search) and paging, kept in the URL
// so a filtered view can be bookmarked or linked from the dashboard. Clicking an order opens its detail.
import { useCallback, useState } from 'react'
import {
  Box,
  Button,
  Card,
  Container,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import { useSearchParams } from 'react-router-dom'
import { adminApi } from '../../api/admin'
import PageTransition from '../../components/PageTransition'
import OrderStatusBadge from '../../components/OrderStatusBadge'
import AdminOrderDetailDialog from './AdminOrderDetailDialog'
import { AdminPageHeader, EmptyState, LoadError } from './AdminBits'
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  formatDateTime,
  formatINR,
  paymentMethodLabel,
  useAdminQuery,
} from './adminUtils'

const PAGE_SIZES = [10, 20, 50]
const DEFAULT_SIZE = 20
const SORTS = [
  { value: 'orderedAt,desc', label: 'Newest first' },
  { value: 'orderedAt,asc', label: 'Oldest first' },
  { value: 'grandTotal,desc', label: 'Highest total' },
  { value: 'grandTotal,asc', label: 'Lowest total' },
]

/** URL query -> filter values, with defaults. */
function readFilters(sp) {
  const size = Number(sp.get('size'))
  return {
    status: ORDER_STATUSES.includes(sp.get('status')) ? sp.get('status') : '',
    from: sp.get('from') || '',
    to: sp.get('to') || '',
    q: sp.get('q') || '',
    sort: SORTS.some((s) => s.value === sp.get('sort')) ? sp.get('sort') : SORTS[0].value,
    page: Math.max(0, Number(sp.get('page')) || 0),
    size: PAGE_SIZES.includes(size) ? size : DEFAULT_SIZE,
  }
}

export default function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = readFilters(searchParams)
  const rangeError = filters.from && filters.to && filters.from > filters.to ? "'From' must be on or before 'To'" : null

  // A string key keeps the loader stable across renders that do not change the query.
  const queryKey = searchParams.toString()
  const loadOrders = useCallback(() => {
    const f = readFilters(new URLSearchParams(queryKey))
    if (f.from && f.to && f.from > f.to) return Promise.resolve(null)
    const params = { page: f.page, size: f.size, sort: f.sort }
    if (f.status) params.status = f.status
    if (f.from) params.from = f.from
    if (f.to) params.to = f.to
    if (f.q.trim()) params.q = f.q.trim()
    return adminApi.getOrders(params)
  }, [queryKey])
  const { data, error, loading, reload } = useAdminQuery(loadOrders)
  const orders = data?.content || []

  const [qInput, setQInput] = useState(filters.q)
  const [detail, setDetail] = useState({ id: null, open: false })

  /** Changes filters; any change other than the page goes back to page 0. */
  const update = (changes) => {
    const next = { ...filters, page: 0, ...changes }
    const sp = new URLSearchParams()
    if (next.status) sp.set('status', next.status)
    if (next.from) sp.set('from', next.from)
    if (next.to) sp.set('to', next.to)
    if (next.q.trim()) sp.set('q', next.q.trim())
    if (next.sort !== SORTS[0].value) sp.set('sort', next.sort)
    if (next.page) sp.set('page', String(next.page))
    if (next.size !== DEFAULT_SIZE) sp.set('size', String(next.size))
    setSearchParams(sp, { replace: true })
  }

  const hasFilters = filters.status || filters.from || filters.to || filters.q

  return (
    <PageTransition>
      <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 }, px: { xs: 2, sm: 3 } }}>
        <AdminPageHeader title="Orders" subtitle="Find orders, check details and move them through the kitchen." />

        {/* Filters */}
        <Card sx={{ p: 2, mb: 2, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'flex-start' }}>
            <Box
              component="form"
              onSubmit={(e) => {
                e.preventDefault()
                update({ q: qInput })
              }}
              sx={{ display: 'flex', gap: 1, flex: { xs: '1 1 100%', md: '1 1 280px' } }}
            >
              <TextField
                size="small"
                fullWidth
                placeholder="Order number, name or phone"
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                slotProps={{
                  htmlInput: { maxLength: 100, 'aria-label': 'Search orders' },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ color: 'text.secondary' }} />
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <Button type="submit" variant="contained" sx={{ px: 2, flexShrink: 0 }}>
                Search
              </Button>
            </Box>
            <TextField
              select
              size="small"
              label="Status"
              value={filters.status}
              onChange={(e) => update({ status: e.target.value })}
              sx={{ flex: { xs: '1 1 100%', sm: '1 1 180px', md: '0 0 190px' } }}
            >
              <MenuItem value="">All statuses</MenuItem>
              {ORDER_STATUSES.map((s) => (
                <MenuItem key={s} value={s}>
                  {ORDER_STATUS_LABELS[s]}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              size="small"
              type="date"
              label="From"
              value={filters.from}
              onChange={(e) => update({ from: e.target.value })}
              error={Boolean(rangeError)}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{ flex: { xs: '1 1 140px', md: '0 0 160px' } }}
            />
            <TextField
              size="small"
              type="date"
              label="To"
              value={filters.to}
              onChange={(e) => update({ to: e.target.value })}
              error={Boolean(rangeError)}
              helperText={rangeError}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{ flex: { xs: '1 1 140px', md: '0 0 160px' } }}
            />
            <TextField
              select
              size="small"
              label="Sort"
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value })}
              sx={{ flex: { xs: '1 1 100%', sm: '1 1 160px', md: '0 0 160px' } }}
            >
              {SORTS.map((s) => (
                <MenuItem key={s.value} value={s.value}>
                  {s.label}
                </MenuItem>
              ))}
            </TextField>
            {hasFilters && (
              <Button
                onClick={() => {
                  setQInput('')
                  update({ status: '', from: '', to: '', q: '' })
                }}
              >
                Clear filters
              </Button>
            )}
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            Dates are order days in Asia/Kolkata, both inclusive.
          </Typography>
        </Card>

        {error && <LoadError error={error} onRetry={reload} fallback="Could not load orders." />}

        <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', position: 'relative' }}>
          {loading && <LinearProgress sx={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1 }} />}
          {!loading && !error && orders.length === 0 ? (
            <EmptyState icon={<ReceiptLongOutlinedIcon />} title="No orders found">
              {hasFilters ? 'No orders match these filters.' : 'Orders appear here once customers place them.'}
            </EmptyState>
          ) : (
            <>
              <TableContainer>
                <Table sx={{ minWidth: 760 }}>
                  <TableHead sx={{ bgcolor: 'brand.softer' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800 }}>Order</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Customer</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Placed</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800 }}>
                        Total
                      </TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Status</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800 }}>
                        <Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                          Actions
                        </Box>
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody sx={{ opacity: loading ? 0.6 : 1, transition: 'opacity .2s' }}>
                    {orders.map((order) => (
                      <TableRow
                        key={order.id}
                        hover
                        onClick={() => setDetail({ id: order.id, open: true })}
                        sx={{ cursor: 'pointer' }}
                      >
                        <TableCell>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'brand.accent' }}>
                            {order.orderNumber}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {order.itemCount} item{order.itemCount === 1 ? '' : 's'} · {paymentMethodLabel(order.paymentMethod)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                            {order.deliveryName || '—'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {[order.deliveryPhone, order.deliveryCity].filter(Boolean).join(' · ')}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ whiteSpace: 'nowrap' }}>
                            {formatDateTime(order.orderedAt)}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}>
                            {formatINR(order.grandTotal)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <OrderStatusBadge status={order.status} />
                        </TableCell>
                        <TableCell align="right">
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={(e) => {
                              e.stopPropagation()
                              setDetail({ id: order.id, open: true })
                            }}
                            sx={{ py: 0.5, px: 1.5 }}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <TablePagination
                component="div"
                count={data?.totalElements ?? 0}
                page={data ? Math.min(filters.page, Math.max(0, (data.totalPages || 1) - 1)) : 0}
                rowsPerPage={filters.size}
                rowsPerPageOptions={PAGE_SIZES}
                labelRowsPerPage="Rows"
                onPageChange={(_, page) => update({ page })}
                onRowsPerPageChange={(e) => update({ size: Number(e.target.value) })}
                sx={{ borderTop: '1px solid', borderTopColor: 'divider', overflowX: 'auto' }}
              />
            </>
          )}
        </Card>

        <AdminOrderDetailDialog
          orderId={detail.id}
          open={detail.open}
          onClose={() => setDetail((d) => ({ ...d, open: false }))}
          onChanged={reload}
        />
      </Container>
    </PageTransition>
  )
}
