import { useState } from 'react'
import { Card, CardMedia, CardContent, Typography, Box, Button, Chip, IconButton, Skeleton } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import RemoveIcon from '@mui/icons-material/Remove'
import { motion } from 'framer-motion'
import { useCart } from '../hooks/useCart'
import { formatINR } from '../utils/format'

  // Official food standard veg (green circle) / non-veg (red circle) indicator
  export function VegBadge({ isVeg, size = 16 }) {
    const color = isVeg ? '#2E7D32' : '#D32F2F'
    const dotSize = Math.max(6, Math.round(size * 0.46)) // crisp circular dot
    return (
      <Box
        title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
        aria-label={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
        sx={{
          width: size,
          height: size,
          border: `1.5px solid ${color}`,
          borderRadius: '3px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.paper',
          flexShrink: 0,
          boxSizing: 'border-box',
          mt: '2px',
        }}
      >
        <Box
          sx={{
            width: dotSize,
            height: dotSize,
            borderRadius: '50%', // Circle symbol for both red (non-veg) and green (veg)
            bgcolor: color,
          }}
        />
      </Box>
    )
  }

  export default function DishCard({ dish, onClick }) {
    const { cart, addItem, updateQuantity } = useCart()
    const [imageLoaded, setImageLoaded] = useState(false)

    const cartItem = cart?.items?.find((i) => i.menuItemId === dish.id)
    const quantity = cartItem?.quantity || 0

    const isOrderable = dish.orderable ?? (dish.available && dish.stockQuantity > 0)
    const isOutOfStock = dish.stockQuantity === 0 || !isOrderable

    const handleAdd = (e) => {
      e.stopPropagation()
      addItem(dish.id, 1, dish.name)
    }

    const handleIncrement = (e) => {
      e.stopPropagation()
      updateQuantity(dish.id, quantity + 1)
    }

    const handleDecrement = (e) => {
      e.stopPropagation()
      updateQuantity(dish.id, quantity - 1)
    }

    const imgSrc =
      dish.imageUrl ||
      `https://placehold.co/400x300/FFF8E1/B8860B?text=${encodeURIComponent(dish.name)}`

    return (
      <motion.div
        whileHover={{ y: -4, boxShadow: '0 10px 25px rgba(255,193,7,0.18)' }}
        whileTap={{ scale: 0.98 }}
        transition={{ duration: 0.2 }}
        style={{ height: '100%', width: '100%', display: 'flex' }}
      >
        <Card
          onClick={() => onClick && onClick(dish)}
          sx={{
            height: { xs: 320, sm: 340, md: 350 },
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 3,
            border: '1px solid', borderColor: 'divider',
            cursor: onClick ? 'pointer' : 'default',
            position: 'relative',
            overflow: 'hidden',
            bgcolor: 'background.paper',
            boxSizing: 'border-box',
            transition: 'border-color 0.2s, box-shadow 0.2s',
            '&:hover': { borderColor: 'primary.main' },
          }}
        >
          {/* Uniform responsive image container */}
          <Box
            sx={{
              position: 'relative',
              height: { xs: 140, sm: 155, md: 165 },
              width: '100%',
              bgcolor: 'brand.softer',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            {!imageLoaded && (
              <Skeleton
                variant="rectangular"
                width="100%"
                height="100%"
                sx={{ position: 'absolute', top: 0, left: 0, zIndex: 1 }}
                animation="wave"
              />
            )}
            <CardMedia
              component="img"
              image={imgSrc}
              alt={dish.name}
              loading="lazy"
              onLoad={() => setImageLoaded(true)}
              sx={{
                height: '100%',
                width: '100%',
                objectFit: 'cover',
                transition: 'opacity 0.3s ease, transform 0.35s ease',
                '&:hover': { transform: 'scale(1.05)' },
                filter: isOutOfStock ? 'grayscale(80%) opacity(70%)' : 'none',
                opacity: imageLoaded ? 1 : 0,
              }}
            />

            {dish.categoryName && (
              <Chip
                label={dish.categoryName}
                size="small"
                sx={{
                  position: 'absolute',
                  top: 8,
                  left: 8,
                  zIndex: 2,
                  bgcolor: 'rgba(255,255,255,0.92)',
                  fontWeight: 600,
                  fontSize: { xs: '0.65rem', sm: '0.7rem' },
                  height: 22,
                  backdropFilter: 'blur(4px)',
                  border: '1px solid rgba(0,0,0,0.06)',
                }}
              />
            )}

            {isOutOfStock && (
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: 2,
                  bgcolor: 'rgba(0,0,0,0.45)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Chip
                  label="Sold Out"
                  color="error"
                  sx={{ fontWeight: 800, px: 1, fontSize: { xs: '0.72rem', sm: '0.8rem' }, height: 24 }}
                />
              </Box>
            )}
          </Box>

          {/* Card Content — fixed height box so cards have 100% identical dimensions */}
          <CardContent
            sx={{
              flexGrow: 1,
              p: { xs: 1.25, sm: 1.5, md: 2 },
              display: 'flex',
              flexDirection: 'column',
              boxSizing: 'border-box',
            }}
          >
            {/* Title + Veg indicator — fixed height container */}
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                minHeight: { xs: 38, sm: 40, md: 42 },
                maxHeight: { xs: 38, sm: 40, md: 42 },
                mb: 0.5,
              }}
            >
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 800,
                  fontSize: { xs: '0.85rem', sm: '0.9rem', md: '0.96rem' },
                  lineHeight: 1.25,
                  pr: 0.8,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  color: 'text.primary',
                }}
              >
                {dish.name}
              </Typography>
              <VegBadge isVeg={dish.veg} size={16} />
            </Box>

            {/* Description — fixed 2-line clamp */}
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                fontSize: { xs: '0.72rem', sm: '0.75rem', md: '0.78rem' },
                lineHeight: 1.35,
                minHeight: { xs: 30, sm: 32, md: 34 },
                maxHeight: { xs: 30, sm: 32, md: 34 },
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                mb: 1,
              }}
            >
              {dish.description || 'Freshly prepared with authentic ingredients.'}
            </Typography>

            {/* Bottom row: Price + Add Button / Stepper */}
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mt: 'auto',
                pt: 0.8,
                borderTop: '1px dashed', borderTopColor: 'divider',
                minHeight: 38,
              }}
            >
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 900,
                  fontSize: { xs: '0.95rem', sm: '1.05rem', md: '1.12rem' },
                  color: 'text.primary',
                }}
              >
                {formatINR(dish.price)}
              </Typography>

              {isOutOfStock ? (
                <Button
                  disabled
                  size="small"
                  variant="outlined"
                  sx={{ borderRadius: 2, fontSize: '0.7rem', py: 0.2, px: 1, pointerEvents: 'none' }}
                >
                  Unavailable
                </Button>
              ) : quantity > 0 ? (
                <Box
                  onClick={(e) => e.stopPropagation()}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    bgcolor: 'brand.soft',
                    borderRadius: 2,
                    border: '1.5px solid', borderColor: 'primary.main',
                    overflow: 'hidden',
                  }}
                >
                  <IconButton
                    size="small"
                    onClick={handleDecrement}
                    sx={{ p: { xs: 0.4, md: 0.5 }, color: 'text.primary' }}
                  >
                    <RemoveIcon sx={{ fontSize: { xs: 14, md: 16 } }} />
                  </IconButton>
                  <Typography
                    sx={{
                      px: { xs: 0.8, md: 1 },
                      fontWeight: 800,
                      fontSize: { xs: '0.8rem', md: '0.88rem' },
                      minWidth: 18,
                      textAlign: 'center',
                    }}
                  >
                    {quantity}
                  </Typography>
                  <IconButton
                    size="small"
                    onClick={handleIncrement}
                    sx={{ p: { xs: 0.4, md: 0.5 }, color: 'text.primary' }}
                  >
                    <AddIcon sx={{ fontSize: { xs: 14, md: 16 } }} />
                  </IconButton>
                </Box>
              ) : (
                <motion.div whileTap={{ scale: 0.9 }} onClick={(e) => e.stopPropagation()}>
                  <Button
                    variant="contained"
                    color="primary"
                    size="small"
                    startIcon={<AddIcon sx={{ fontSize: { xs: 14, md: 16 } }} />}
                    onClick={handleAdd}
                    sx={{
                      fontWeight: 800,
                      px: { xs: 1.2, sm: 1.5, md: 2 },
                      py: { xs: 0.4, md: 0.6 },
                      borderRadius: 2,
                      fontSize: { xs: '0.74rem', md: '0.8rem' },
                      boxShadow: '0 2px 8px rgba(255,193,7,0.35)',
                    }}
                  >
                    ADD
                  </Button>
                </motion.div>
              )}
            </Box>
          </CardContent>
        </Card>
      </motion.div>
    )
  }
