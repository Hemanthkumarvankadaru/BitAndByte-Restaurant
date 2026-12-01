import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Divider,
  Grid,
  IconButton,
  LinearProgress,
  Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import RemoveIcon from '@mui/icons-material/Remove'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../../hooks/useCart'
import { VegBadge } from '../../components/DishCard'
import PageTransition from '../../components/PageTransition'
import { freeDeliveryProgress, problemLines } from '../../utils/cartSummary'
import { formatINR } from '../../utils/format'

/** The cart exactly as the server prices it (CartResponse). Checkout follows `canCheckout`. */
export default function CartPage() {
  const { cart, updateQuantity, removeItem, clearCart } = useCart()
  const navigate = useNavigate()

  const items = cart?.items || []
  const delivery = freeDeliveryProgress(cart)
  const problems = problemLines(cart)
  const canCheckout = Boolean(cart?.canCheckout)

  if (items.length === 0) {
    return (
      <PageTransition>
        <Container maxWidth="sm" sx={{ py: 10, textAlign: 'center' }}>
          <Box
            sx={{
              width: 90,
              height: 90,
              borderRadius: '50%',
              bgcolor: 'brand.soft',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 3,
            }}
          >
            <ShoppingBagOutlinedIcon sx={{ fontSize: 44, color: 'brand.accent' }} />
          </Box>
          <Typography variant="h4" sx={{ fontWeight: 900, mb: 1 }}>
            Your cart is empty
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
            Explore the menu and add a few dishes.
          </Typography>
          <Button component={Link} to="/menu" variant="contained" size="large" sx={{ fontWeight: 800, px: 4 }}>
            Browse menu
          </Button>
        </Container>
      </PageTransition>
    )
  }

  return (
    <PageTransition>
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 900, fontSize: { xs: '1.5rem', md: '2.125rem' } }}>
            Your cart ({cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'})
          </Typography>
          <Button color="error" size="small" onClick={clearCart} startIcon={<DeleteOutlineIcon />}>
            Clear cart
          </Button>
        </Box>

        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Card sx={{ mb: 3, borderRadius: 3, border: '1px solid', borderColor: 'brand.border', bgcolor: 'brand.softer' }}>
              <CardContent sx={{ p: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                  <LocalShippingOutlinedIcon sx={{ color: 'brand.accent' }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 800 }} data-testid="free-delivery">
                    {delivery.free ? (
                      <Box component="span" sx={{ color: 'success.main' }}>
                        You get free delivery!
                      </Box>
                    ) : (
                      <>
                        Add{' '}
                        <Box component="span" sx={{ color: 'error.main' }}>
                          {formatINR(delivery.shortfall)}
                        </Box>{' '}
                        more for free delivery (orders above {formatINR(delivery.threshold)})
                      </>
                    )}
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={delivery.percent}
                  aria-label="Progress to free delivery"
                  sx={{ height: 8, borderRadius: 4, bgcolor: 'brand.soft', '& .MuiLinearProgress-bar': { bgcolor: 'primary.main' } }}
                />
              </CardContent>
            </Card>

            {problems.length > 0 && (
              <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
                {problems.length === 1 ? 'One dish needs' : `${problems.length} dishes need`} your attention before
                checkout.
              </Alert>
            )}

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {items.map((item) => (
                <Card
                  key={item.menuItemId}
                  data-testid="cart-line"
                  sx={{
                    borderRadius: 3,
                    border: '1px solid',
                    borderColor: item.problem ? 'error.main' : 'divider',
                    p: { xs: 1.5, sm: 2 },
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 }, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
                    <Avatar src={item.imageUrl} alt={item.name} variant="rounded" sx={{ width: 64, height: 64, borderRadius: 2 }} />
                    <Box sx={{ flexGrow: 1, minWidth: 0, flexBasis: { xs: 'calc(100% - 80px)', sm: 'auto' } }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <VegBadge isVeg={item.veg} size={14} />
                        <Typography variant="subtitle1" sx={{ fontWeight: 800 }} noWrap>
                          {item.name}
                        </Typography>
                      </Box>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>
                        {formatINR(item.unitPrice)} each
                      </Typography>
                      {item.problem && (
                        <Typography variant="caption" sx={{ color: 'error.main', fontWeight: 700, display: 'block', mt: 0.5 }}>
                          {item.problemMessage}
                        </Typography>
                      )}
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 }, ml: { xs: 'auto', sm: 0 } }}>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          bgcolor: 'brand.soft',
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: 'primary.main',
                          p: 0.3,
                        }}
                      >
                        <IconButton
                          size="small"
                          aria-label={`Remove one ${item.name}`}
                          onClick={() => updateQuantity(item.menuItemId, item.quantity - 1)}
                        >
                          <RemoveIcon fontSize="small" />
                        </IconButton>
                        <Typography sx={{ px: 1.5, fontWeight: 800, fontSize: '0.9rem' }} aria-label="Quantity">
                          {item.quantity}
                        </Typography>
                        <IconButton
                          size="small"
                          aria-label={`Add one ${item.name}`}
                          disabled={item.quantity >= item.stockQuantity}
                          onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)}
                        >
                          <AddIcon fontSize="small" />
                        </IconButton>
                      </Box>

                      <Typography variant="subtitle1" sx={{ fontWeight: 800, minWidth: 80, textAlign: 'right' }}>
                        {formatINR(item.lineTotal)}
                      </Typography>

                      <IconButton
                        size="small"
                        aria-label={`Remove ${item.name} from cart`}
                        onClick={() => removeItem(item.menuItemId)}
                        sx={{ color: 'text.disabled', '&:hover': { color: 'error.main' } }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </Box>
                </Card>
              ))}
            </Box>
          </Grid>

          <Grid size={{ xs: 12, md: 5 }}>
            <Card
              sx={{
                borderRadius: 4,
                border: '1px solid',
                borderColor: 'divider',
                position: { md: 'sticky' },
                top: 90,
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h5" sx={{ fontWeight: 900, mb: 2.5 }}>
                  Bill summary
                </Typography>

                <BillRow label="Item subtotal" value={formatINR(cart.subtotal)} testId="bill-subtotal" />
                <BillRow
                  label="Delivery fee"
                  value={Number(cart.deliveryCharge) === 0 ? 'FREE' : formatINR(cart.deliveryCharge)}
                  highlight={Number(cart.deliveryCharge) === 0}
                  testId="bill-delivery"
                />
                <BillRow label={`GST (${Number(cart.gstPercent ?? 5)}%)`} value={formatINR(cart.taxAmount)} testId="bill-tax" />

                <Divider sx={{ my: 2 }} />

                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                  <Typography variant="h6" sx={{ fontWeight: 900 }}>
                    Grand total
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 900 }} data-testid="bill-total">
                    {formatINR(cart.grandTotal)}
                  </Typography>
                </Box>

                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  endIcon={<ArrowForwardIcon />}
                  disabled={!canCheckout}
                  onClick={() => navigate('/checkout')}
                  sx={{ py: 1.5, fontWeight: 800, fontSize: '1.05rem' }}
                >
                  Proceed to checkout
                </Button>
                {!canCheckout && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, textAlign: 'center' }}>
                    Fix the highlighted dishes to continue.
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </PageTransition>
  )
}

function BillRow({ label, value, highlight = false, testId }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
      <Typography variant="body1" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body1" sx={{ fontWeight: 700, color: highlight ? 'success.main' : 'inherit' }} data-testid={testId}>
        {value}
      </Typography>
    </Box>
  )
}
