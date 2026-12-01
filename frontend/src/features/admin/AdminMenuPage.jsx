// Admin dish list: server-side search, filters and paging (kept in the URL), add/edit dialog,
// quick stock dialog (PATCH .../stock) and soft delete.
import { useCallback, useState } from 'react'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import SearchIcon from '@mui/icons-material/Search'
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { adminApi } from '../../api/admin'
import PageTransition from '../../components/PageTransition'
import AdminDishFormDialog from './AdminDishFormDialog'
import { AdminPageHeader, EmptyState, LoadError, VegMark } from './AdminBits'
import { errorCode, errorMessage, fieldErrorMap, formatINR, useAdminQuery } from './adminUtils'

const PAGE_SIZES = [10, 25, 50, 100]
const DEFAULT_SIZE = 25
const SORTS = [
  { value: 'name,asc', label: 'Name A–Z' },
  { value: 'name,desc', label: 'Name Z–A' },
  { value: 'price,asc', label: 'Price, low to high' },
  { value: 'price,desc', label: 'Price, high to low' },
  { value: 'stockQuantity,asc', label: 'Stock, lowest first' },
  { value: 'stockQuantity,desc', label: 'Stock, highest first' },
  { value: 'updatedAt,desc', label: 'Recently changed' },
  { value: 'createdAt,desc', label: 'Newest' },
]

function readFilters(sp) {
  const size = Number(sp.get('size'))
  const veg = sp.get('veg')
  return {
    q: sp.get('q') || '',
    category: sp.get('category') || '',
    veg: veg === 'true' || veg === 'false' ? veg : '',
    availableOnly: sp.get('availableOnly') === 'true',
    includeDeleted: sp.get('includeDeleted') === 'true',
    sort: SORTS.some((s) => s.value === sp.get('sort')) ? sp.get('sort') : SORTS[0].value,
    page: Math.max(0, Number(sp.get('page')) || 0),
    size: PAGE_SIZES.includes(size) ? size : DEFAULT_SIZE,
  }
}

/** The status chip: why a dish can or cannot be ordered. */
function dishState(item) {
  if (item.deleted) return { label: 'Deleted', bg: 'brand.subtle', color: 'text.disabled' }
  if (!item.available) return { label: 'Switched off', bg: 'brand.subtle', color: 'text.secondary' }
  if (item.stockQuantity === 0) return { label: 'Out of stock', bg: 'brand.errorSoft', color: 'error.main' }
  if (!item.orderable) return { label: 'Category hidden', bg: 'brand.warningSoft', color: 'warning.main' }
  return { label: 'Orderable', bg: 'brand.successSoft', color: 'success.main' }
}

function StockDialog({ item, onClose, onSaved }) {
  const [value, setValue] = useState(String(item.stockQuantity))
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const fieldError = fieldErrorMap(error).stockQuantity
  const conflict = errorCode(error) === 'CONCURRENT_UPDATE'

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const qty = value.trim() === '' ? null : Number(value)
      const saved = await adminApi.updateStock(item.id, qty, item.version)
      toast.success(`Stock for ${saved.name}: ${saved.stockQuantity}`)
      onSaved()
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onClose={saving ? undefined : onClose} maxWidth="xs" fullWidth>
      <Box component="form" onSubmit={save} noValidate>
        <DialogTitle sx={{ fontWeight: 900 }}>Stock: {item.name}</DialogTitle>
        <DialogContent>
          {error && !fieldError && (
            <Alert
              severity={conflict ? 'warning' : 'error'}
              sx={{ mb: 2 }}
              action={
                conflict && (
                  <Button color="inherit" size="small" onClick={onSaved}>
                    Reload list
                  </Button>
                )
              }
            >
              {conflict
                ? 'This dish was changed by someone else since the list loaded. Reload the list and try again.'
                : errorMessage(error, 'Could not update stock.')}
            </Alert>
          )}
          <TextField
            autoFocus
            fullWidth
            label="Units in stock"
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            error={Boolean(fieldError)}
            helperText={fieldError || 'Zero makes the dish unorderable. Restocking makes it orderable again.'}
            slotProps={{ htmlInput: { min: 0, max: 100000, step: 1, inputMode: 'numeric' } }}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving} sx={{ minWidth: 110 }}>
            {saving ? <CircularProgress size={20} color="inherit" /> : 'Update stock'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}

export default function AdminMenuPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = readFilters(searchParams)

  const queryKey = searchParams.toString()
  const loadItems = useCallback(() => {
    const f = readFilters(new URLSearchParams(queryKey))
    const params = { page: f.page, size: f.size, sort: f.sort }
    if (f.q.trim()) params.q = f.q.trim()
    if (f.category) params.category = f.category
    if (f.veg) params.veg = f.veg
    if (f.availableOnly) params.availableOnly = true
    if (f.includeDeleted) params.includeDeleted = true
    return adminApi.getMenuItems(params)
  }, [queryKey])
  const { data, error, loading, reload } = useAdminQuery(loadItems)
  const items = data?.content || []

  const categoriesQuery = useAdminQuery(adminApi.getCategories)
  const categories = categoriesQuery.data || []

  const [qInput, setQInput] = useState(filters.q)
  const [dishDialog, setDishDialog] = useState({ key: null, open: false, item: null })
  const [stockItem, setStockItem] = useState(null)
  const [deleteItem, setDeleteItem] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const update = (changes) => {
    const next = { ...filters, page: 0, ...changes }
    const sp = new URLSearchParams()
    if (next.q.trim()) sp.set('q', next.q.trim())
    if (next.category) sp.set('category', next.category)
    if (next.veg) sp.set('veg', next.veg)
    if (next.availableOnly) sp.set('availableOnly', 'true')
    if (next.includeDeleted) sp.set('includeDeleted', 'true')
    if (next.sort !== SORTS[0].value) sp.set('sort', next.sort)
    if (next.page) sp.set('page', String(next.page))
    if (next.size !== DEFAULT_SIZE) sp.set('size', String(next.size))
    setSearchParams(sp, { replace: true })
  }

  const openDish = (item) => setDishDialog({ key: item ? `edit-${item.id}-${item.version}` : `new-${Date.now()}`, open: true, item })

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await adminApi.deleteMenuItem(deleteItem.id)
      toast.success(`${deleteItem.name} deleted`)
      setDeleteItem(null)
      reload()
      categoriesQuery.reload() // item counts change
    } catch (err) {
      toast.error(errorMessage(err, 'Could not delete the dish.'))
    } finally {
      setDeleting(false)
    }
  }

  const hasFilters = filters.q || filters.category || filters.veg || filters.availableOnly || filters.includeDeleted

  return (
    <PageTransition>
      <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 }, px: { xs: 2, sm: 3 } }}>
        <AdminPageHeader
          title="Menu"
          subtitle="Dishes, prices, availability and stock"
          actions={
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => openDish(null)}
              disabled={categories.length === 0}
            >
              Add dish
            </Button>
          }
        />

        {categoriesQuery.error && (
          <LoadError error={categoriesQuery.error} onRetry={categoriesQuery.reload} fallback="Could not load categories." />
        )}
        {!categoriesQuery.loading && !categoriesQuery.error && categories.length === 0 && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Add a category first; every dish belongs to one.
          </Alert>
        )}

        {/* Filters */}
        <Card sx={{ p: 2, mb: 2, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
            <Box
              component="form"
              onSubmit={(e) => {
                e.preventDefault()
                update({ q: qInput })
              }}
              sx={{ display: 'flex', gap: 1, flex: { xs: '1 1 100%', md: '1 1 260px' } }}
            >
              <TextField
                size="small"
                fullWidth
                placeholder="Search dishes"
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                slotProps={{
                  htmlInput: { maxLength: 100, 'aria-label': 'Search dishes' },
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
              label="Category"
              value={categories.some((c) => String(c.id) === filters.category) ? filters.category : ''}
              onChange={(e) => update({ category: String(e.target.value) })}
              sx={{ flex: { xs: '1 1 100%', sm: '1 1 170px', md: '0 0 180px' } }}
            >
              <MenuItem value="">All categories</MenuItem>
              {categories.map((c) => (
                <MenuItem key={c.id} value={String(c.id)}>
                  {c.name}
                  {c.active ? '' : ' (inactive)'}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Diet"
              value={filters.veg}
              onChange={(e) => update({ veg: e.target.value })}
              sx={{ flex: { xs: '1 1 120px', md: '0 0 130px' } }}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="true">Veg</MenuItem>
              <MenuItem value="false">Non-veg</MenuItem>
            </TextField>
            <TextField
              select
              size="small"
              label="Sort"
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value })}
              sx={{ flex: { xs: '1 1 160px', md: '0 0 190px' } }}
            >
              {SORTS.map((s) => (
                <MenuItem key={s.value} value={s.value}>
                  {s.label}
                </MenuItem>
              ))}
            </TextField>
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={filters.availableOnly}
                  onChange={(e) => update({ availableOnly: e.target.checked })}
                />
              }
              label="Orderable only"
            />
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={filters.includeDeleted}
                  onChange={(e) => update({ includeDeleted: e.target.checked })}
                />
              }
              label="Show deleted"
            />
            {hasFilters && (
              <Button
                onClick={() => {
                  setQInput('')
                  update({ q: '', category: '', veg: '', availableOnly: false, includeDeleted: false })
                }}
              >
                Clear filters
              </Button>
            )}
          </Box>
        </Card>

        {error && <LoadError error={error} onRetry={reload} fallback="Could not load dishes." />}

        <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', position: 'relative' }}>
          {loading && <LinearProgress sx={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1 }} />}
          {!loading && !error && items.length === 0 ? (
            <EmptyState icon={<RestaurantMenuIcon />} title="No dishes found">
              {hasFilters ? 'No dishes match these filters.' : 'Add your first dish to start taking orders.'}
            </EmptyState>
          ) : (
            <>
              <TableContainer>
                <Table sx={{ minWidth: 780 }}>
                  <TableHead sx={{ bgcolor: 'brand.softer' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800 }}>Dish</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Category</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800 }}>
                        Price
                      </TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Stock</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Status</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800 }}>
                        Actions
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody sx={{ opacity: loading ? 0.6 : 1, transition: 'opacity .2s' }}>
                    {items.map((item) => {
                      const state = dishState(item)
                      return (
                        <TableRow key={item.id} hover sx={{ opacity: item.deleted ? 0.6 : 1 }}>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                              <Avatar src={item.imageUrl || undefined} alt="" variant="rounded" sx={{ width: 44, height: 44, bgcolor: 'brand.soft', color: 'brand.accent' }}>
                                <RestaurantMenuIcon fontSize="small" />
                              </Avatar>
                              <Box sx={{ minWidth: 0 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                  <VegMark veg={item.veg} size={14} />
                                  <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                                    {item.name}
                                  </Typography>
                                </Box>
                                {item.description && (
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{ display: 'block', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                                  >
                                    {item.description}
                                  </Typography>
                                )}
                              </Box>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2">{item.categoryName}</Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="body2" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                              {formatINR(item.price)}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={`${item.stockQuantity} in stock`}
                              size="small"
                              variant="outlined"
                              clickable={!item.deleted}
                              disabled={item.deleted}
                              onClick={item.deleted ? undefined : () => setStockItem(item)}
                              sx={{
                                fontWeight: 700,
                                color: item.stockQuantity === 0 ? 'error.main' : 'text.primary',
                                borderColor: item.stockQuantity === 0 ? 'error.main' : 'divider',
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            <Chip label={state.label} size="small" sx={{ fontWeight: 700, bgcolor: state.bg, color: state.color }} />
                          </TableCell>
                          <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                            {item.deleted ? (
                              <Typography variant="caption" color="text.secondary">
                                Kept for order history
                              </Typography>
                            ) : (
                              <>
                                <Tooltip title="Edit">
                                  <IconButton size="small" aria-label={`Edit ${item.name}`} onClick={() => openDish(item)}>
                                    <EditIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Delete">
                                  <IconButton
                                    size="small"
                                    color="error"
                                    aria-label={`Delete ${item.name}`}
                                    onClick={() => setDeleteItem(item)}
                                  >
                                    <DeleteOutlineIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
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

        {dishDialog.key && (
          <AdminDishFormDialog
            key={dishDialog.key}
            open={dishDialog.open}
            item={dishDialog.item}
            categories={categories}
            onClose={() => setDishDialog((d) => ({ ...d, open: false }))}
            onSaved={() => {
              setDishDialog((d) => ({ ...d, open: false }))
              reload()
              categoriesQuery.reload()
            }}
          />
        )}

        {stockItem && (
          <StockDialog
            key={stockItem.id}
            item={stockItem}
            onClose={() => setStockItem(null)}
            onSaved={() => {
              setStockItem(null)
              reload()
            }}
          />
        )}

        <Dialog open={Boolean(deleteItem)} onClose={deleting ? undefined : () => setDeleteItem(null)} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ fontWeight: 900 }}>Delete {deleteItem?.name}?</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary">
              The dish disappears from the menu and from customers' carts. It is kept for order history and can be
              seen with "Show deleted".
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setDeleteItem(null)} disabled={deleting}>
              Keep it
            </Button>
            <Button variant="contained" color="error" onClick={confirmDelete} disabled={deleting} sx={{ minWidth: 100 }}>
              {deleting ? <CircularProgress size={20} color="inherit" /> : 'Delete'}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </PageTransition>
  )
}
