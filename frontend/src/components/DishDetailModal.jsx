import { Dialog, DialogContent, Box, Typography, IconButton, Button, Chip } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import AddIcon from '@mui/icons-material/Add'
import RemoveIcon from '@mui/icons-material/Remove'
import { VegBadge } from './DishCard'
import { useCart } from '../hooks/useCart'
import { formatINR } from '../utils/format'

export default function DishDetailModal({ dish, open, onClose }) {
  const { cart, addItem, updateQuantity } = useCart()

  if (!dish) return null

  const cartItem = cart?.items?.find((i) => i.menuItemId === dish.id)
  const quantity = cartItem?.quantity || 0
  const isOrderable = dish.orderable ?? (dish.available && dish.stockQuantity > 0)
  const isOutOfStock = dish.stockQuantity === 0 || !isOrderable

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <Box sx={{ position: 'relative' }}>
        <IconButton
          onClick={onClose}
          sx={{
            position: 'absolute',
            top: 12,
            right: 12,
            bgcolor: 'rgba(255,255,255,0.9)',
            zIndex: 1,
            '&:hover': { bgcolor: 'background.paper' },
          }}
        >
          <CloseIcon />
        </IconButton>

        <Box
          component="img"
          src={dish.imageUrl || `https://placehold.co/600x400/FFF8E1/B8860B?text=${encodeURIComponent(dish.name)}`}
          alt={dish.name}
          sx={{
            width: '100%',
            height: 260,
            objectFit: 'cover',
            bgcolor: 'brand.softer',
          }}
        />

        <DialogContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>
                {dish.name}
              </Typography>
              {dish.categoryName && (
                <Chip label={dish.categoryName} size="small" sx={{ mr: 1, fontWeight: 600 }} />
              )}
            </Box>
            <VegBadge isVeg={dish.veg} size={22} />
          </Box>

          <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary', my: 1.5 }}>
            {formatINR(dish.price)}
          </Typography>

          <Typography variant="body1" color="text.secondary" sx={{ mb: 3, lineHeight: 1.6 }}>
            {dish.description || 'Prepared fresh with high-grade local ingredients and authentic culinary traditions.'}
          </Typography>

          {isOutOfStock ? (
            <Chip label="Currently Out of Stock" color="error" sx={{ fontWeight: 700, py: 1 }} />
          ) : quantity > 0 ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                In Your Cart:
              </Typography>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  bgcolor: 'brand.soft',
                  borderRadius: 2,
                  border: '1px solid', borderColor: 'primary.main',
                  p: 0.5,
                }}
              >
                <IconButton size="small" onClick={() => updateQuantity(dish.id, quantity - 1)}>
                  <RemoveIcon />
                </IconButton>
                <Typography sx={{ px: 2, fontWeight: 800 }}>{quantity}</Typography>
                <IconButton size="small" onClick={() => updateQuantity(dish.id, quantity + 1)}>
                  <AddIcon />
                </IconButton>
              </Box>
            </Box>
          ) : (
            <Button
              fullWidth
              variant="contained"
              color="primary"
              size="large"
              startIcon={<AddIcon />}
              onClick={() => addItem(dish.id, 1, dish.name)}
              sx={{
                fontWeight: 700,
                py: 1.2,
                fontSize: '1rem',
                borderRadius: 2,
                boxShadow: '0 4px 12px rgba(255,193,7,0.4)',
              }}
            >
              Add to Cart • {formatINR(dish.price)}
            </Button>
          )}
        </DialogContent>
      </Box>
    </Dialog>
  )
}
