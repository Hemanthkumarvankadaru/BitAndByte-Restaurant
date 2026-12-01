import { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Pagination,
  Tab,
  Tabs,
  Typography,
} from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import { Link, useNavigate } from 'react-router-dom'
import { ordersApi } from '../../api/orders'
import OrderStatusBadge from '../../components/OrderStatusBadge'
import PageTransition from '../../components/PageTransition'
import { errorMessage } from '../../utils/apiErrors'
import { formatDateTime, formatINR } from '../../utils/format'

const PAGE_SIZE = 10

// "Active" covers every order that is not finished yet, including unpaid ones.
const TABS = [
  { value: 'ALL', label: 'All', statuses: [] },
  { value: 'ACTIVE', label: 'Active', statuses: ['PENDING', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY'] },
  { value: 'DELIVERED', label: 'Delivered', statuses: ['DELIVERED'] },
  { value: 'CANCELLED', label: 'Cancelled', statuses: ['CANCELLED'] },
]

export default function OrdersPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('ALL')
  const [page, setPage] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const statuses = TABS.find((t) => t.value === tab).statuses
    ordersApi
      .getOrders({ page, size: PAGE_SIZE, sort: 'orderedAt,desc', status: statuses.length ? statuses : undefined })
      .then((data) => {
        if (active) {
          setResult(data)
          setError('')
        }
      })
      .catch((err) => {
        if (active) {
          setResult({ content: [], totalPages: 0 })
          setError(errorMessage(err, 'Could not load your orders'))
        }
      })
    return () => {
      active = false
    }
  }, [tab, page])

  const changeTab = (_, value) => {
    setTab(value)
    setPage(0)
    setResult(null)
  }

  const orders = result?.content || []

  return (
    <PageTransition>
      <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
        <Typography variant="h4" sx={{ fontWeight: 900, mb: 1, fontSize: { xs: '1.6rem', md: '2.125rem' } }}>
          My orders
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Track active orders and look back at past ones
        </Typography>

        <Tabs
          value={tab}
          onChange={changeTab}
          variant="scrollable"
          allowScrollButtonsMobile
          sx={{ mb: 3, borderBottom: '1px solid', borderBottomColor: 'divider' }}
        >
          {TABS.map((t) => (
            <Tab key={t.value} label={t.label} value={t.value} sx={{ fontWeight: 700 }} />
          ))}
        </Tabs>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {result === null ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress aria-label="Loading orders" />
          </Box>
        ) : orders.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <ReceiptLongIcon sx={{ fontSize: 60, color: 'text.disabled', mb: 1.5 }} />
            <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>
              No orders here yet
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Orders you place will show up in this list.
            </Typography>
            <Button component={Link} to="/menu" variant="contained">
              Order food now
            </Button>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
            {orders.map((order) => (
              <Card key={order.id} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="h6" sx={{ fontWeight: 900, wordBreak: 'break-all' }}>
                        #{order.orderNumber}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Placed {formatDateTime(order.orderedAt)}
                      </Typography>
                    </Box>
                    <OrderStatusBadge status={order.status} />
                  </Box>

                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1,
                      flexWrap: 'wrap',
                      pt: 1.5,
                      borderTop: '1px solid',
                      borderTopColor: 'divider',
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'} •{' '}
                      <Box component="span" sx={{ fontWeight: 800, color: 'text.primary' }}>
                        {formatINR(order.grandTotal)}
                      </Box>
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      {order.status === 'PENDING' && (
                        <Button variant="contained" size="small" onClick={() => navigate(`/orders/${order.id}?pay=1`)}>
                          Pay now
                        </Button>
                      )}
                      <Button
                        variant="outlined"
                        size="small"
                        endIcon={<ArrowForwardIcon />}
                        onClick={() => navigate(`/orders/${order.id}`)}
                      >
                        Details
                      </Button>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            ))}
            {result.totalPages > 1 && (
              <Pagination
                count={result.totalPages}
                page={page + 1}
                onChange={(_, value) => setPage(value - 1)}
                sx={{ alignSelf: 'center', mt: 1 }}
              />
            )}
          </Box>
        )}
      </Container>
    </PageTransition>
  )
}
