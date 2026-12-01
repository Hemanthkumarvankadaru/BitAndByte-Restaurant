import { useState, useEffect } from 'react'
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardActionArea,
  Avatar,
  Chip,
} from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment'
import FastfoodIcon from '@mui/icons-material/Fastfood'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { menuApi } from '../../api/menu'
import DishCard from '../../components/DishCard'
import DishDetailModal from '../../components/DishDetailModal'
import { SkeletonGrid } from '../../components/SkeletonCard'
import PageTransition from '../../components/PageTransition'

// Pre-defined category order for "What are you craving today?" (2 rows of 4):
// Row 1: Starters, Main Course, Biryani, Tandoor & Grill
// Row 2: Rice & Noodles, Desserts, Beverages, Combos & Meals
const CATEGORY_DISPLAY_ORDER = [
  'starter',
  'main course',
  'biryani',
  'tandoor',
  'rice & noodles',
  'dessert',
  'beverage',
  'combo',
]

function getSortedCategories(cats) {
  if (!cats || !cats.length) return []
  return [...cats].sort((a, b) => {
    const aName = (a.name || '').toLowerCase()
    const bName = (b.name || '').toLowerCase()
    let aIdx = CATEGORY_DISPLAY_ORDER.findIndex((k) => aName.includes(k))
    let bIdx = CATEGORY_DISPLAY_ORDER.findIndex((k) => bName.includes(k))
    if (aIdx === -1) aIdx = 99
    if (bIdx === -1) bIdx = 99
    return aIdx - bIdx
  })
}

export default function HomePage() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [featuredDishes, setFeaturedDishes] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedDish, setSelectedDish] = useState(null)

  useEffect(() => {
    let mounted = true
    const loadHomeData = async () => {
      try {
        const [cats, menuPage] = await Promise.all([
          menuApi.getCategories(),
          menuApi.getMenu({ size: 12, sort: 'name,asc' }),
        ])
        if (mounted) {
          setCategories(cats || [])
          setFeaturedDishes(menuPage?.content || [])
        }
      } catch {
        // ignore
      } finally {
        if (mounted) setLoading(false)
      }
    }
    loadHomeData()
    return () => {
      mounted = false
    }
  }, [])

  return (
    <PageTransition>
      {/* Hero Section */}
      <Box
        sx={{
          bgcolor: 'background.paper',
          pt: { xs: 5, md: 8 },
          pb: { xs: 6, md: 9 },
          borderBottom: '1px solid', borderBottomColor: 'divider',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Subtle decorative circles */}
        <Box
          sx={{
            position: 'absolute',
            top: -60,
            right: -60,
            width: 320,
            height: 320,
            borderRadius: '50%',
            bgcolor: 'rgba(255,193,7,0.12)',
            zIndex: 0,
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            bottom: -80,
            left: -80,
            width: 260,
            height: 260,
            borderRadius: '50%',
            bgcolor: 'rgba(255,213,79,0.1)',
            zIndex: 0,
          }}
        />

        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
          <Grid container spacing={4} alignItems="center">
            <Grid size={{ xs: 12, md: 7 }}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                <Typography
                  variant="h1"
                  sx={{
                    fontSize: { xs: '2.4rem', sm: '3.2rem', md: '3.8rem' },
                    fontWeight: 900,
                    lineHeight: 1.15,
                    color: 'text.primary',
                    mb: 2,
                  }}
                >
                  Craving Good Food? <br />
                  <span
                    style={{
                      background: 'linear-gradient(90deg, #FFA000 0%, #FFC107 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    Delivered In Minutes.
                  </span>
                </Typography>

                <Typography
                  variant="body1"
                  sx={{
                    fontSize: { xs: '1rem', md: '1.2rem' },
                    color: 'text.secondary',
                    maxWidth: 540,
                    mb: 4,
                    lineHeight: 1.6,
                  }}
                >
                  Authentic Hyderabadi Biryanis, sizzling Tandoor kebabs, gourmet curries, and comforting desserts straight to your doorstep.
                </Typography>

                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <Button
                    component={Link}
                    to="/menu"
                    variant="contained"
                    color="primary"
                    size="large"
                    endIcon={<ArrowForwardIcon />}
                    sx={{
                      fontWeight: 800,
                      px: 3.5,
                      py: 1.5,
                      fontSize: '1.05rem',
                      boxShadow: '0 4px 14px rgba(255,193,7,0.45)',
                    }}
                  >
                    Explore Menu
                  </Button>
                  <Button
                    component={Link}
                    to="/menu?veg=true"
                    variant="outlined"
                    size="large"
                    sx={{
                      fontWeight: 700,
                      px: 3,
                      py: 1.5,
                      borderColor: 'divider',
                      color: 'success.main',
                      '&:hover': { borderColor: 'success.main', bgcolor: 'brand.successSoft' },
                    }}
                  >
                    Pure Veg Specials
                  </Button>
                </Box>
              </motion.div>
            </Grid>

            <Grid size={{ xs: 12, md: 5 }}>
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45, delay: 0.1 }}
              >
                <Box
                  sx={{
                    position: 'relative',
                    borderRadius: 5,
                    overflow: 'hidden',
                    boxShadow: '0 16px 36px rgba(0,0,0,0.12)',
                    border: '4px solid #FFFFFF',
                    bgcolor: 'brand.softer',
                  }}
                >
                  <Box
                    component="img"
                    src="https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800&auto=format&fit=crop&q=80"
                    alt="Authentic Dum Biryani"
                    sx={{
                      width: '100%',
                      height: { xs: 260, sm: 400 },
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                  <Box
                    sx={{
                      position: 'absolute',
                      bottom: 16,
                      left: 16,
                      right: 16,
                      p: 2,
                      bgcolor: 'rgba(255,255,255,0.95)',
                      borderRadius: 3,
                      backdropFilter: 'blur(8px)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
                    }}
                  >
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                        Special Dum Biryani
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                        ₹299 • Freshly Prepared
                      </Typography>
                    </Box>
                    <Chip
                      label="Free Delivery > ₹500"
                      size="small"
                      sx={{ bgcolor: 'brand.soft', color: 'text.primary', fontWeight: 700 }}
                    />
                  </Box>
                </Box>
              </motion.div>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Categories Horizontal Showcase */}
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800 }}>
              What are you craving today?
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Explore our chef-curated culinary categories
            </Typography>
          </Box>
          <Button
            component={Link}
            to="/menu"
            endIcon={<ArrowForwardIcon />}
            sx={{ fontWeight: 700, color: 'brand.accent' }}
          >
            See All
          </Button>
        </Box>

        {/* 2 lines of 4 cards on desktop, perfectly equal in width and height */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(2, 1fr)',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(4, 1fr)',
            },
            gap: { xs: 2, md: 2.5 },
            width: '100%',
          }}
        >
          {getSortedCategories(categories).map((cat) => (
            <motion.div
              key={cat.id}
              whileHover={{ y: -4, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.2 }}
              style={{ width: '100%', display: 'flex' }}
            >
              <Card
                onClick={() => navigate(`/menu?category=${cat.id}`)}
                sx={{
                  width: '100%',
                  height: 165,
                  borderRadius: 3,
                  border: '1.5px solid', borderColor: 'divider',
                  cursor: 'pointer',
                  bgcolor: 'background.paper',
                  textAlign: 'center',
                  p: 1.5,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s, box-shadow 0.2s, background-color 0.2s',
                  '&:hover': {
                    borderColor: 'primary.main',
                    boxShadow: '0 8px 24px rgba(255,193,7,0.22)',
                    bgcolor: 'brand.softer',
                  },
                }}
              >
                <CardActionArea
                  sx={{
                    borderRadius: 2,
                    height: '100%',
                    width: '100%',
                    p: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <Avatar
                    src={cat.imageUrl}
                    alt={cat.name}
                    sx={{
                      width: 58,
                      height: 58,
                      mx: 'auto',
                      mb: 1.2,
                      bgcolor: 'brand.soft',
                      color: 'text.primary',
                      fontWeight: 800,
                      border: '2px solid', borderColor: 'brand.border',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                    }}
                  >
                    <FastfoodIcon sx={{ color: 'brand.accent', fontSize: 26 }} />
                  </Avatar>
                  <Typography
                    variant="subtitle1"
                    sx={{
                      fontWeight: 800,
                      color: 'text.primary',
                      fontSize: '0.94rem',
                      lineHeight: 1.25,
                      minHeight: '2.5rem',
                      maxHeight: '2.5rem',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      textAlign: 'center',
                      mb: 0.5,
                    }}
                  >
                    {cat.name}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: 'brand.accent',
                      fontWeight: 700,
                      fontSize: '0.74rem',
                      bgcolor: 'brand.soft',
                      px: 1,
                      py: 0.2,
                      borderRadius: 1,
                    }}
                  >
                    {cat.itemCount || 3}+ dishes
                  </Typography>
                </CardActionArea>
              </Card>
            </motion.div>
          ))}
        </Box>
      </Container>

      {/* Featured / Popular Dishes */}
      <Box sx={{ bgcolor: 'background.paper', py: 6, borderTop: '1px solid', borderTopColor: 'divider' }}>
        <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3, md: 4 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  bgcolor: 'brand.warningSoft',
                  color: 'warning.main',
                  p: 1,
                  borderRadius: 2,
                  display: 'flex',
                }}
              >
                <LocalFireDepartmentIcon />
              </Box>
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 800 }}>
                  Popular Right Now
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Most loved dishes ordered in your area
                </Typography>
              </Box>
            </Box>
            <Button
              component={Link}
              to="/menu"
              variant="outlined"
              sx={{ fontWeight: 700, borderRadius: 2 }}
            >
              Full Menu
            </Button>
          </Box>

          {loading ? (
            <SkeletonGrid count={12} />
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'repeat(2, 1fr)',      // phones: 2 cards in a row
                  sm: 'repeat(3, 1fr)',      // tablets: 3 cards in a row
                  md: 'repeat(4, 1fr)',      // laptops: 4 cards in a row
                  lg: 'repeat(4, 1fr)',      // standard desktop: 4 cards in a row
                  xl: 'repeat(6, 1fr)',      // big size screens: 6 cards in a row
                },
                gap: { xs: 1.5, sm: 2, md: 2.5 },
                width: '100%',
              }}
            >
              {featuredDishes.map((dish) => (
                <DishCard key={dish.id} dish={dish} onClick={setSelectedDish} />
              ))}
            </Box>
          )}
        </Container>
      </Box>

      {/* Promo Bar */}
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Box
          sx={{
            p: { xs: 3, md: 5 },
            borderRadius: 4,
            background: 'linear-gradient(135deg, #FFC107 0%, #FFD54F 100%)',
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 3,
            boxShadow: '0 8px 24px rgba(255,193,7,0.3)',
          }}
        >
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary', mb: 1 }}>
              Enjoy Free Delivery on Orders Over ₹500!
            </Typography>
            <Typography variant="body1" sx={{ color: 'text.primary', fontWeight: 600 }}>
              No coupon code needed. Discount is automatically calculated at checkout.
            </Typography>
          </Box>
          <Button
            component={Link}
            to="/menu"
            variant="contained"
            sx={{
              bgcolor: '#1A1A1A',
              color: '#FFFFFF',
              fontWeight: 800,
              px: 4,
              py: 1.5,
              fontSize: '1rem',
              '&:hover': { bgcolor: '#333333' },
              whiteSpace: 'nowrap',
            }}
          >
            Order Now
          </Button>
        </Box>
      </Container>

      {/* Dish Detail Dialog */}
      <DishDetailModal
        dish={selectedDish}
        open={Boolean(selectedDish)}
        onClose={() => setSelectedDish(null)}
      />
    </PageTransition>
  )
}
