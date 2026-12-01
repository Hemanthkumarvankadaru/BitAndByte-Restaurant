import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Chip,
  Divider,
  CircularProgress,
  Alert,
} from '@mui/material'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import CancelIcon from '@mui/icons-material/Cancel'
import HourglassTopIcon from '@mui/icons-material/HourglassTop'
import ScienceIcon from '@mui/icons-material/Science'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import { ordersApi } from '../../api/orders'
import { testPaymentApi } from '../../api/testPayment'
import PageTransition from '../../components/PageTransition'
import { formatINR } from '../../utils/format'
import toast from 'react-hot-toast'

export default function PaymentSimulationPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null) // 'CONFIRM' | 'CANCEL' | null
  const [result, setResult] = useState(null) // { type: 'confirmed' | 'cancelled' | 'pending' }

  // Dev-only page (see AppRoutes): simulates the Razorpay result when no keys are configured.
  useEffect(() => {
    let active = true
    ordersApi
      .getOrder(id)
      .then((data) => {
        if (!active) return
        setOrder(data)
        // An order that is no longer waiting for payment shows its outcome directly.
        if (data.status === 'CANCELLED') {
          setResult({ type: 'cancelled' })
        } else if (data.status !== 'PENDING') {
          setResult({ type: 'confirmed' })
        }
      })
      .catch(() => {
        if (!active) return
        toast.error('Failed to load order')
        navigate('/orders', { replace: true })
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id, navigate])

  const handleAction = async (action) => {
    if (action === 'PENDING') {
      setResult({ type: 'pending' })
      toast('Order left as pending — no payment processed', { icon: '⏳' })
      return
    }

    try {
      setActionLoading(action)
      const updatedOrder = await testPaymentApi.simulate(id, action)
      setOrder(updatedOrder)
      setResult({ type: action === 'CONFIRM' ? 'confirmed' : 'cancelled' })

      if (action === 'CONFIRM') {
        toast.success('Payment successful! Order confirmed & sent to kitchen 🍳')
      } else {
        toast.error('Payment cancelled. Order has been cancelled.')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to simulate payment')
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <CircularProgress sx={{ color: 'primary.main' }} />
      </Box>
    )
  }

  // Result screen after action
  if (result) {
    const configs = {
      confirmed: {
        icon: <CheckCircleIcon sx={{ fontSize: 80, color: 'success.main' }} />,
        title: 'Payment Successful!',
        subtitle: 'Order confirmed and sent to the kitchen',
        bgcolor: 'brand.successSoft',
        borderColor: 'success.main',
        chipLabel: 'CONFIRMED',
        chipColor: 'success',
      },
      cancelled: {
        icon: <CancelIcon sx={{ fontSize: 80, color: 'error.main' }} />,
        title: 'Payment Cancelled',
        subtitle: 'Order has been cancelled. Stock has been restored.',
        bgcolor: 'brand.errorSoft',
        borderColor: 'error.main',
        chipLabel: 'CANCELLED',
        chipColor: 'error',
      },
      pending: {
        icon: <HourglassTopIcon sx={{ fontSize: 80, color: 'warning.main' }} />,
        title: 'Payment Pending',
        subtitle: 'Order is waiting for payment. You can complete it later from your orders page.',
        bgcolor: 'brand.warningSoft',
        borderColor: 'warning.main',
        chipLabel: 'PENDING',
        chipColor: 'warning',
      },
    }

    const config = configs[result.type]

    return (
      <PageTransition>
        <Container maxWidth="sm" sx={{ py: 6 }}>
          <Card
            sx={{
              borderRadius: 4,
              border: "2px solid",
              borderColor: config.borderColor,
              bgcolor: config.bgcolor,
              textAlign: 'center',
              p: 4,
            }}
          >
            {config.icon}
            <Typography variant="h4" sx={{ fontWeight: 900, mt: 2, mb: 1 }}>
              {config.title}
            </Typography>
            <Chip
              label={config.chipLabel}
              color={config.chipColor}
              sx={{ fontWeight: 900, mb: 2 }}
            />
            <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
              {config.subtitle}
            </Typography>
            {order && (
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>
                Order #{order.orderNumber} • {formatINR(order.grandTotal)}
              </Typography>
            )}

            <Divider sx={{ my: 2 }} />

            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                startIcon={<ReceiptLongIcon />}
                onClick={() => navigate(`/orders/${id}`)}
                color="secondary"
                sx={{ fontWeight: 700 }}
              >
                View Order Details
              </Button>
              <Button
                variant="outlined"
                onClick={() => navigate('/orders')}
                sx={{ fontWeight: 700 }}
              >
                All Orders
              </Button>
              <Button
                variant="outlined"
                onClick={() => navigate('/menu')}
                sx={{ fontWeight: 700 }}
              >
                Order More
              </Button>
            </Box>

            {result.type === 'confirmed' && (
              <Alert severity="success" sx={{ mt: 3, borderRadius: 2, textAlign: 'left' }}>
                <strong>Kitchen has been notified!</strong> Check the Kitchen KDS at{' '}
                <strong>/kitchen</strong> to see this order in the &quot;Incoming Orders&quot; column.
              </Alert>
            )}
          </Card>
        </Container>
      </PageTransition>
    )
  }

  // Payment simulation screen with 3 buttons
  return (
    <PageTransition>
      <Container maxWidth="sm" sx={{ py: 6 }}>
        {/* Header */}
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <ScienceIcon sx={{ fontSize: 48, color: 'warning.main', mb: 1 }} />
          <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5 }}>
            Payment Simulation
          </Typography>
          <Chip
            label="TEST MODE — Razorpay not configured"
            size="small"
            sx={{ bgcolor: 'brand.warningSoft', color: 'warning.main', fontWeight: 800 }}
          />
        </Box>

        {/* Order Info */}
        <Card sx={{ borderRadius: 3, mb: 4, border: '1px solid', borderColor: 'divider' }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle2" color="text.secondary">
                Order
              </Typography>
              <Chip
                label="PENDING"
                size="small"
                sx={{ bgcolor: 'brand.warningSoft', color: 'warning.main', fontWeight: 800 }}
              />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 900 }}>
              #{order?.orderNumber}
            </Typography>
            <Divider sx={{ my: 1.5 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">
                Total Amount
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 900 }}>
                {formatINR(order?.grandTotal)}
              </Typography>
            </Box>
          </CardContent>
        </Card>

        {/* Info */}
        <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
          Choose a payment outcome below. This simulates what Razorpay would do after the customer
          completes (or abandons) the payment flow.
        </Alert>

        {/* Three Action Buttons */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {/* PROCEED / CONFIRM */}
          <Card
            sx={{
              borderRadius: 3,
              border: '2px solid', borderColor: 'success.main',
              bgcolor: 'brand.successSoft',
              cursor: actionLoading ? 'wait' : 'pointer',
              transition: 'transform 0.15s, box-shadow 0.15s',
              '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
            }}
            onClick={() => !actionLoading && handleAction('CONFIRM')}
          >
            <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              {actionLoading === 'CONFIRM' ? (
                <CircularProgress size={40} sx={{ color: 'success.main' }} />
              ) : (
                <CheckCircleIcon sx={{ fontSize: 40, color: 'success.main' }} />
              )}
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 900, color: 'success.main' }}>
                  ✅ Proceed — Payment Successful
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Order moves to <strong>CONFIRMED</strong> → appears on Kitchen KDS → cooking starts
                </Typography>
              </Box>
            </CardContent>
          </Card>

          {/* CANCEL */}
          <Card
            sx={{
              borderRadius: 3,
              border: '2px solid', borderColor: 'error.main',
              bgcolor: 'brand.errorSoft',
              cursor: actionLoading ? 'wait' : 'pointer',
              transition: 'transform 0.15s, box-shadow 0.15s',
              '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
            }}
            onClick={() => !actionLoading && handleAction('CANCEL')}
          >
            <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              {actionLoading === 'CANCEL' ? (
                <CircularProgress size={40} sx={{ color: 'error.main' }} />
              ) : (
                <CancelIcon sx={{ fontSize: 40, color: 'error.main' }} />
              )}
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 900, color: 'error.main' }}>
                  ❌ Cancel — Payment Failed
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Order moves to <strong>CANCELLED</strong> → stock restored → no kitchen order
                </Typography>
              </Box>
            </CardContent>
          </Card>

          {/* PENDING */}
          <Card
            sx={{
              borderRadius: 3,
              border: '2px solid', borderColor: 'warning.main',
              bgcolor: 'brand.soft',
              cursor: actionLoading ? 'wait' : 'pointer',
              transition: 'transform 0.15s, box-shadow 0.15s',
              '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
            }}
            onClick={() => !actionLoading && handleAction('PENDING')}
          >
            <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              <HourglassTopIcon sx={{ fontSize: 40, color: 'warning.main' }} />
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 900, color: 'warning.main' }}>
                  ⏳ Pending — Leave as Pending
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Order stays <strong>PENDING</strong> → no kitchen order yet → can be confirmed later
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Box>
      </Container>
    </PageTransition>
  )
}
