// Add or edit a dish. Sends the full MenuItemRequest: imageUrl null when empty, and on update the
// version that was loaded, so a concurrent edit answers 409 instead of being overwritten.
import { useState } from 'react'
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  InputAdornment,
  MenuItem,
  Switch,
  TextField,
  useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import toast from 'react-hot-toast'
import { adminApi } from '../../api/admin'
import { blankToNull, errorCode, errorMessage, fieldErrorMap } from './adminUtils'

const FORM_FIELDS = ['categoryId', 'name', 'description', 'price', 'imageUrl', 'stockQuantity', 'available', 'veg']

function toForm(item, defaultCategoryId) {
  if (!item) {
    return {
      name: '',
      categoryId: defaultCategoryId ?? '',
      description: '',
      price: '',
      imageUrl: '',
      stockQuantity: '20',
      veg: true,
      available: true,
      version: null,
    }
  }
  return {
    name: item.name ?? '',
    categoryId: item.categoryId ?? '',
    description: item.description ?? '',
    price: item.price != null ? String(item.price) : '',
    imageUrl: item.imageUrl ?? '',
    stockQuantity: item.stockQuantity != null ? String(item.stockQuantity) : '',
    veg: Boolean(item.veg),
    available: Boolean(item.available),
    version: item.version ?? null,
  }
}

function toPayload(form) {
  const price = String(form.price).trim()
  const stock = String(form.stockQuantity).trim()
  const payload = {
    categoryId: form.categoryId === '' ? null : Number(form.categoryId),
    name: form.name.trim(),
    description: blankToNull(form.description),
    // JSON numbers are read as BigDecimal from their text, so 299.5 stays exact; the backend checks
    // the 2-decimal rule and answers with a field error.
    price: price === '' ? null : Number(price),
    imageUrl: blankToNull(form.imageUrl),
    stockQuantity: stock === '' ? null : Number(stock),
    available: form.available,
    veg: form.veg,
  }
  if (form.version != null) payload.version = form.version
  return payload
}

/**
 * Mount with a `key` per opening (for example the item id) so the form starts from `item`.
 * `item` null means a new dish.
 */
export default function AdminDishFormDialog({ open, item, categories, onClose, onSaved }) {
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const [form, setForm] = useState(() => toForm(item, categories[0]?.id))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null) // { message, conflict }
  const [saving, setSaving] = useState(false)
  const [reloading, setReloading] = useState(false)

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }))
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError(null)
    try {
      const saved = item
        ? await adminApi.updateMenuItem(item.id, toPayload(form))
        : await adminApi.createMenuItem(toPayload(form))
      toast.success(item ? 'Dish updated' : 'Dish added')
      onSaved?.(saved)
    } catch (err) {
      const fields = fieldErrorMap(err)
      setErrors(fields)
      const unmatched = Object.keys(fields).filter((f) => !FORM_FIELDS.includes(f))
      if (errorCode(err) === 'CONCURRENT_UPDATE') {
        setFormError({
          conflict: true,
          message:
            'Someone else changed this dish after you opened it. Load the latest version (your unsaved edits here are replaced), then make your change again.',
        })
      } else if (Object.keys(fields).length === 0 || unmatched.length) {
        setFormError({
          message: [errorMessage(err, 'Could not save the dish.'), ...unmatched.map((f) => `${f}: ${fields[f]}`)].join(' '),
        })
      }
    } finally {
      setSaving(false)
    }
  }

  const loadLatest = async () => {
    setReloading(true)
    try {
      const latest = await adminApi.getMenuItem(item.id)
      setForm(toForm(latest))
      setErrors({})
      setFormError(null)
      toast.success('Loaded the latest version')
    } catch (err) {
      setFormError({ message: errorMessage(err, 'Could not load the latest version.') })
    } finally {
      setReloading(false)
    }
  }

  const fieldProps = (field) => ({
    error: Boolean(errors[field]),
    helperText: errors[field],
  })

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth fullScreen={fullScreen}>
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <DialogTitle sx={{ fontWeight: 900 }}>{item ? `Edit ${item.name}` : 'Add a dish'}</DialogTitle>
        <DialogContent dividers>
          {formError && (
            <Alert
              severity={formError.conflict ? 'warning' : 'error'}
              sx={{ mb: 2 }}
              action={
                formError.conflict && (
                  <Button color="inherit" size="small" onClick={loadLatest} disabled={reloading}>
                    {reloading ? <CircularProgress size={16} color="inherit" /> : 'Load latest'}
                  </Button>
                )
              }
            >
              {formError.message}
            </Alert>
          )}
          <Grid container spacing={2}>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                required
                autoFocus
                label="Name"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                slotProps={{ htmlInput: { maxLength: 100 } }}
                {...fieldProps('name')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                fullWidth
                required
                label="Category"
                value={form.categoryId}
                onChange={(e) => set('categoryId', e.target.value)}
                {...fieldProps('categoryId')}
              >
                {categories.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name}
                    {c.active ? '' : ' (inactive)'}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                label="Price"
                type="number"
                value={form.price}
                onChange={(e) => set('price', e.target.value)}
                slotProps={{
                  htmlInput: { min: 0.01, step: 0.01, inputMode: 'decimal' },
                  input: { startAdornment: <InputAdornment position="start">₹</InputAdornment> },
                }}
                {...fieldProps('price')}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                minRows={2}
                label="Description"
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                slotProps={{ htmlInput: { maxLength: 1000 } }}
                {...fieldProps('description')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                label="Stock"
                type="number"
                value={form.stockQuantity}
                onChange={(e) => set('stockQuantity', e.target.value)}
                slotProps={{ htmlInput: { min: 0, max: 100000, step: 1, inputMode: 'numeric' } }}
                {...fieldProps('stockQuantity')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Image URL"
                placeholder="https://…"
                value={form.imageUrl}
                onChange={(e) => set('imageUrl', e.target.value)}
                slotProps={{
                  htmlInput: { maxLength: 500 },
                  input: form.imageUrl.trim()
                    ? {
                        endAdornment: (
                          <InputAdornment position="end">
                            <Avatar src={form.imageUrl.trim()} variant="rounded" sx={{ width: 28, height: 28 }} />
                          </InputAdornment>
                        ),
                      }
                    : undefined,
                }}
                {...fieldProps('imageUrl')}
                helperText={errors.imageUrl || 'Optional. Leave empty for no image.'}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControlLabel
                control={<Switch checked={form.veg} onChange={(e) => set('veg', e.target.checked)} color="success" />}
                label="Vegetarian"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControlLabel
                control={
                  <Switch checked={form.available} onChange={(e) => set('available', e.target.checked)} />
                }
                label="On the menu (switch off to hide it)"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving || reloading} sx={{ minWidth: 110 }}>
            {saving ? <CircularProgress size={20} color="inherit" /> : item ? 'Save changes' : 'Add dish'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}
