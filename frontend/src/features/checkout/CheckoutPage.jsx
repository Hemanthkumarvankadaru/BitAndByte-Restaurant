import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  Grid,
  Radio,
  RadioGroup,
  Skeleton,
  Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import CreditCardIcon from '@mui/icons-material/CreditCard'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useCart } from '../../hooks/useCart'
import { useAuth } from '../../hooks/useAuth'
import { useRazorpayCheckout } from '../../hooks/useRazorpayCheckout'
import { addressesApi } from '../../api/addresses'
import { ordersApi } from '../../api/orders'
import AddressFormDialog from '../../components/AddressFormDialog'
import PageTransition from '../../components/PageTransition'
import { errorMessage } from '../../utils/apiErrors'
import { formatINR } from '../../utils/format'

/**
 * Checkout: choose an address, place the order, pay online with Razorpay.
 * There is no cash on delivery. An order is created PENDING and becomes CONFIRMED only when
 * the backend has verified the payment; unpaid orders are cancelled after 30 minutes.
 */
export default function CheckoutPage() {
  const { cart, loading: cartLoading, fetchCart } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { pay, busy: paying } = useRazorpayCheckout()

  const [addresses, setAddresses] = useState(null)
  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState('')
  const [addressDialogOpen, setAddressDialogOpen] = useState(false)

  const loadAddresses = useCallback(async (selectId) => {
    try {
      const data = (await addressesApi.getAddresses()) || []
      setAddresses(data)
      setSelectedAddressId((current) => {
        if (selectId) return selectId
        if (current && data.some((a) => a.id === current)) return current
        return (data.find((a) => a.defaultAddress) || data[0])?.id ?? null
      })
    } catch (err) {
      setAddresses([])
      setError(errorMessage(err, 'Could not load your addresses'))
    }
  }, [])

  useEffect(() => {
    loadAddresses()
  }, [loadAddresses])

  const handleCreateAddress = async (body) => {
    const created = await addressesApi.createAddress(body)
    toast.success('Address added')
    setAddressDialogOpen(false)
    await loadAddresses(created.id)
  }

  const items = cart?.items || []
  const canCheckout = Boolean(cart?.canCheckout)
  const busy = placing || paying

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      setError('Please select or add a delivery address.')
      return
    }
    setError('')
    setPlacing(true)
    let order
    try {
      order = await ordersApi.placeOrder({ addressId: selectedAddressId, paymentMethod: 'RAZORPAY' })
      await fetchCart()
    } catch (err) {
      setError(errorMessage(err, 'Could not place the order. Please check your cart and try again.'))
      setPlacing(false)
      return
    }
    setPlacing(false)

    try {
      const result = await pay(order, { name: user?.fullName, email: user?.email, contact: user?.phone })
      if (result.status === 'paid') {
        toast.success(`Payment received. Order ${order.orderNumber} is confirmed!`)
        navigate(`/orders/${order.id}`, { replace: true })
      } else if (result.status === 'simulate') {
        toast('Razorpay keys are not set; using the test payment page (dev only).', { icon: '🧪' })
        navigate(`/payment-test/${order.id}`, { replace: true })
      } else {
        toast(`Order ${order.orderNumber} is waiting for payment. Pay within 30 minutes.`, { icon: '⏳' })
        navigate(`/orders/${order.id}`, { replace: true })
      }
    } catch (err) {
      toast.error(err.response ? errorMessage(err) : err.message)
      navigate(`/orders/${order.id}`, { replace: true })
    }
  }

  if (!cartLoading && cart && items.length === 0) {
    return (
      <PageTransition>
        <Container maxWidth="sm" sx={{ py: 10, textAlign: 'center' }}>
          <Typography variant="h5" sx={{ fontWeight: 900, mb: 1 }}>
            Your cart is empty
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Add some dishes before checking out.
          </Typography>
          <Button component={Link} to="/menu" variant="contained">
            Browse menu
          </Button>
        </Container>
      </PageTransition>
    )
  }

  return (
    <PageTransition>
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
        <Typography variant="h4" sx={{ fontWeight: 900, mb: 3, fontSize: { xs: '1.6rem', md: '2.125rem' } }}>
          Checkout
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
            {error}
          </Alert>
        )}
        {cart && !canCheckout && items.length > 0 && (
          <Alert
            severity="warning"
            sx={{ mb: 3, borderRadius: 2 }}
            action={
              <Button color="inherit" size="small" component={Link} to="/cart">
                Review cart
              </Button>
            }
          >
            Some dishes in your cart can&apos;t be ordered right now. Fix them in your cart first.
          </Alert>
        )}

        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Card sx={{ mb: 4, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    1. Delivery address
                  </Typography>
                  <Button size="small" startIcon={<AddIcon />} onClick={() => setAddressDialogOpen(true)}>
                    Add address
                  </Button>
                </Box>

                {addresses === null ? (
                  <Skeleton variant="rounded" height={88} />
                ) : addresses.length === 0 ? (
                  <Box sx={{ textAlign: 'center', py: 3 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      No saved addresses yet.
                    </Typography>
                    <Button variant="outlined" onClick={() => setAddressDialogOpen(true)}>
                      Add new address
                    </Button>
                  </Box>
                ) : (
                  <RadioGroup
                    value={selectedAddressId ?? ''}
                    onChange={(e) => setSelectedAddressId(Number(e.target.value))}
                    aria-label="Delivery address"
                  >
                    {addresses.map((addr) => {
                      const selected = selectedAddressId === addr.id
                      return (
                        <Box
                          key={addr.id}
                          onClick={() => setSelectedAddressId(addr.id)}
                          sx={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            p: 2,
                            mb: 1.5,
                            borderRadius: 2,
                            border: '1.5px solid',
                            borderColor: selected ? 'primary.main' : 'divider',
                            bgcolor: selected ? 'brand.softer' : 'background.paper',
                            cursor: 'pointer',
                          }}
                        >
                          <Radio
                            checked={selected}
                            value={addr.id}
                            sx={{ p: 0.5, mr: 1.5 }}
                            slotProps={{ input: { 'aria-label': addr.label || 'Address' } }}
                          />
                          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                                {addr.label || 'Address'}
                              </Typography>
                              {addr.defaultAddress && (
                                <Chip label="Default" size="small" sx={{ bgcolor: 'brand.soft', fontWeight: 700, height: 20 }} />
                              )}
                            </Box>
                            <Typography variant="body2" color="text.secondary">
                              {addr.street}, {addr.city}, {addr.state} - {addr.pincode}
                            </Typography>
                            {addr.landmark && (
                              <Typography variant="caption" color="text.secondary">
                                Landmark: {addr.landmark}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      )
                    })}
                  </RadioGroup>
                )}
              </CardContent>
            </Card>

            <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                  2. Payment
                </Typography>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2,
                    p: 2.5,
                    borderRadius: 2.5,
                    border: '2px solid',
                    borderColor: 'primary.main',
                    bgcolor: 'brand.softer',
                  }}
                >
                  <CreditCardIcon sx={{ color: 'brand.accent', fontSize: 32 }} />
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                      Pay online with Razorpay
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      UPI, cards, net banking and wallets. Your order is confirmed as soon as the payment
                      goes through.
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.5, color: 'text.secondary' }}>
                  <LockOutlinedIcon sx={{ fontSize: 16 }} />
                  <Typography variant="caption">
                    Payments are processed by Razorpay. We never see your card details.
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 5 }}>
            <Card sx={{ borderRadius: 4, border: '1px solid', borderColor: 'divider', p: { xs: 2, sm: 3 } }}>
              <Typography variant="h5" sx={{ fontWeight: 900, mb: 2 }}>
                Order summary
              </Typography>

              {items.map((item) => (
                <Box key={item.menuItemId} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mb: 1 }}>
                  <Typography variant="body2" sx={{ minWidth: 0 }}>
                    {item.quantity} × {item.name}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                    {formatINR(item.lineTotal)}
                  </Typography>
                </Box>
              ))}
              <Divider sx={{ my: 2 }} />

              <SummaryRow label="Subtotal" value={formatINR(cart?.subtotal)} />
              <SummaryRow
                label="Delivery"
                value={Number(cart?.deliveryCharge || 0) === 0 ? 'FREE' : formatINR(cart?.deliveryCharge)}
                highlight={Number(cart?.deliveryCharge || 0) === 0}
              />
              <SummaryRow label={`GST (${Number(cart?.gstPercent ?? 5)}%)`} value={formatINR(cart?.taxAmount)} />

              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 900 }}>
                  Total to pay
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 900 }}>
                  {formatINR(cart?.grandTotal)}
                </Typography>
              </Box>

              <Button
                fullWidth
                variant="contained"
                size="large"
                disabled={busy || !selectedAddressId || !canCheckout}
                onClick={handlePlaceOrder}
                sx={{ py: 1.6, fontWeight: 900, fontSize: '1.05rem' }}
              >
                {placing ? 'Placing order…' : paying ? 'Waiting for payment…' : `Place order & pay ${formatINR(cart?.grandTotal)}`}
              </Button>
            </Card>
          </Grid>
        </Grid>

        {addressDialogOpen && (
          <AddressFormDialog open onClose={() => setAddressDialogOpen(false)} onSubmit={handleCreateAddress} />
        )}
      </Container>
    </PageTransition>
  )
}

function SummaryRow({ label, value, highlight = false }) {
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
