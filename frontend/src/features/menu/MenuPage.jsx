import { useState, useEffect, useCallback } from 'react'
import {
  Box,
  Container,
  Typography,
  Grid,
  TextField,
  InputAdornment,
  Chip,
  FormControlLabel,
  Switch,
  Select,
  MenuItem as MuiMenuItem,
  Pagination,
  IconButton,
  Button,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import ClearIcon from '@mui/icons-material/Clear'
import { useSearchParams } from 'react-router-dom'
import { menuApi } from '../../api/menu'
import DishCard from '../../components/DishCard'
import DishDetailModal from '../../components/DishDetailModal'
import { SkeletonGrid } from '../../components/SkeletonCard'
import PageTransition from '../../components/PageTransition'

export default function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const [categories, setCategories] = useState([])
  const [dishes, setDishes] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedDish, setSelectedDish] = useState(null)

  // Filters from URL or state
  const query = searchParams.get('q') || ''
  const categoryId = searchParams.get('category') || ''
  const vegOnly = searchParams.get('veg') === 'true'
  // Hide dishes that are switched off, out of stock or in an inactive category (StockCheck).
  const availableOnly = searchParams.get('available') === 'true'
  const sort = searchParams.get('sort') || 'name,asc'
  const page = parseInt(searchParams.get('page') || '0', 10)

  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)

  // Load categories once
  useEffect(() => {
    menuApi.getCategories().then((cats) => setCategories(cats || [])).catch(() => {})
  }, [])

  // Update URL params helper
  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value !== undefined && value !== null && value !== '') {
      next.set(key, value)
    } else {
      next.delete(key)
    }
    if (key !== 'page') next.set('page', '0') // reset page on filter change
    setSearchParams(next)
  }

  // Fetch menu dishes
  const fetchDishes = useCallback(async () => {
    try {
      setLoading(true)
      const params = {
        page,
        size: 12,
        sort,
      }
      if (query.trim()) params.q = query.trim()
      if (categoryId) params.category = categoryId
      if (vegOnly) params.veg = true
      if (availableOnly) params.availableOnly = true

      const res = await menuApi.getMenu(params)
      setDishes(res.content || [])
      setTotalPages(res.totalPages || 1)
      setTotalElements(res.totalElements || 0)
    } catch {
      setDishes([])
    } finally {
      setLoading(false)
    }
  }, [page, sort, query, categoryId, vegOnly, availableOnly])

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchDishes()
    }, 200)
    return () => clearTimeout(timeout)
  }, [fetchDishes])

  return (
    <PageTransition>
      <Box sx={{ bgcolor: 'background.paper', py: 4, borderBottom: '1px solid', borderBottomColor: 'divider' }}>
        <Container maxWidth="lg">
          <Typography variant="h3" sx={{ fontWeight: 900, mb: 1 }}>
            Our Delicious Menu
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Explore freshly prepared starters, biryanis, main course, and desserts.
          </Typography>

          {/* Search and Quick Filters Bar */}
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, md: 5 }}>
              <TextField
                fullWidth
                placeholder="Search biryani, paneer, curry, kebab..."
                value={query}
                onChange={(e) => updateParam('q', e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: 'brand.accent' }} />
                    </InputAdornment>
                  ),
                  endAdornment: query && (
                    <InputAdornment position="end">
                      <IconButton size="small" onClick={() => updateParam('q', '')}>
                        <ClearIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 7, md: 4 }} sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={vegOnly}
                    onChange={(e) => updateParam('veg', e.target.checked ? 'true' : '')}
                    color="success"
                  />
                }
                label={
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: vegOnly ? 'success.main' : 'inherit' }}>
                    Veg only 🌱
                  </Typography>
                }
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={availableOnly}
                    onChange={(e) => updateParam('available', e.target.checked ? 'true' : '')}
                  />
                }
                label={
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Available now
                  </Typography>
                }
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 5, md: 3 }} sx={{ display: 'flex', justifyContent: { xs: 'flex-start', sm: 'flex-end' } }}>
              <Select
                size="small"
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                sx={{ minWidth: 160, borderRadius: 2 }}
              >
                <MuiMenuItem value="name,asc">Name: A to Z</MuiMenuItem>
                <MuiMenuItem value="name,desc">Name: Z to A</MuiMenuItem>
                <MuiMenuItem value="price,asc">Price: Low to High</MuiMenuItem>
                <MuiMenuItem value="price,desc">Price: High to Low</MuiMenuItem>
              </Select>
            </Grid>
          </Grid>

          {/* Category Pills */}
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              mt: 3,
              overflowX: 'auto',
              pb: 1,
              '&::-webkit-scrollbar': { height: 4 },
              '&::-webkit-scrollbar-thumb': { bgcolor: 'primary.light', borderRadius: 4 },
            }}
          >
            <Chip
              label="All Dishes"
              clickable
              onClick={() => updateParam('category', '')}
              sx={{
                fontWeight: 700,
                bgcolor: !categoryId ? 'primary.main' : 'action.hover',
                color: !categoryId ? 'brand.onYellow' : 'text.primary',
                '&:hover': { bgcolor: 'primary.light' },
              }}
            />
            {categories.map((cat) => {
              const active = String(cat.id) === String(categoryId)
              return (
                <Chip
                  key={cat.id}
                  label={cat.name}
                  clickable
                  onClick={() => updateParam('category', active ? '' : String(cat.id))}
                  sx={{
                    fontWeight: 700,
                    bgcolor: active ? 'primary.main' : 'action.hover',
                    color: active ? 'brand.onYellow' : 'text.primary',
                    '&:hover': { bgcolor: 'primary.light' },
                  }}
                />
              )
            })}
          </Box>
        </Container>
      </Box>

      {/* Main Dishes Grid */}
      <Container maxWidth="xl" sx={{ py: 5, px: { xs: 2, sm: 3, md: 4 } }}>
        {loading ? (
          <SkeletonGrid count={12} />
        ) : dishes.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>
              No dishes found
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Try adjusting your search query or filters.
            </Typography>
            <Button
              variant="contained"
              color="primary"
              onClick={() => setSearchParams(new URLSearchParams())}
              sx={{ fontWeight: 700 }}
            >
              Reset Filters
            </Button>
          </Box>
        ) : (
          <>
            <Box sx={{ mb: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="subtitle2" color="text.secondary">
                Showing {dishes.length} of {totalElements} items
              </Typography>
            </Box>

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
              {dishes.map((dish) => (
                <DishCard key={dish.id} dish={dish} onClick={setSelectedDish} />
              ))}
            </Box>

            {totalPages > 1 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}>
                <Pagination
                  count={totalPages}
                  page={page + 1}
                  onChange={(_, p) => updateParam('page', String(p - 1))}
                  color="primary"
                  size="large"
                />
              </Box>
            )}
          </>
        )}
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
