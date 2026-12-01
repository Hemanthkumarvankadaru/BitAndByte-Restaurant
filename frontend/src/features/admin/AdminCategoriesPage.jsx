// Admin categories: add, edit and delete. PUT replaces the whole record, so the form always sends
// name, description, imageUrl (null when empty), displayOrder and active.
import { useState } from 'react'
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
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import AddIcon from '@mui/icons-material/Add'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined'
import toast from 'react-hot-toast'
import { adminApi } from '../../api/admin'
import PageTransition from '../../components/PageTransition'
import { AdminPageHeader, EmptyState, LoadError } from './AdminBits'
import { blankToNull, errorCode, errorMessage, fieldErrorMap, useAdminQuery } from './adminUtils'

const FORM_FIELDS = ['name', 'description', 'imageUrl', 'displayOrder', 'active']

function toForm(cat) {
  return {
    name: cat?.name ?? '',
    description: cat?.description ?? '',
    imageUrl: cat?.imageUrl ?? '',
    displayOrder: cat?.displayOrder != null ? String(cat.displayOrder) : '0',
    active: cat ? Boolean(cat.active) : true,
  }
}

function toPayload(form) {
  const order = String(form.displayOrder).trim()
  return {
    name: form.name.trim(),
    description: blankToNull(form.description),
    imageUrl: blankToNull(form.imageUrl),
    displayOrder: order === '' ? 0 : Number(order),
    active: form.active,
  }
}

function CategoryFormDialog({ open, category, onClose, onSaved }) {
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const [form, setForm] = useState(() => toForm(category))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)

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
      if (category) {
        await adminApi.updateCategory(category.id, toPayload(form))
        toast.success('Category updated')
      } else {
        await adminApi.createCategory(toPayload(form))
        toast.success('Category added')
      }
      onSaved()
    } catch (err) {
      const fields = fieldErrorMap(err)
      if (errorCode(err) === 'CATEGORY_NAME_TAKEN') {
        fields.name = errorMessage(err)
      }
      setErrors(fields)
      const unmatched = Object.keys(fields).filter((f) => !FORM_FIELDS.includes(f))
      if (Object.keys(fields).length === 0 || unmatched.length) {
        setFormError(
          [errorMessage(err, 'Could not save the category.'), ...unmatched.map((f) => `${f}: ${fields[f]}`)].join(' '),
        )
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth fullScreen={fullScreen}>
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <DialogTitle sx={{ fontWeight: 900 }}>{category ? `Edit ${category.name}` : 'Add a category'}</DialogTitle>
        <DialogContent dividers>
          {formError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {formError}
            </Alert>
          )}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
            <TextField
              label="Name"
              required
              autoFocus
              fullWidth
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              error={Boolean(errors.name)}
              helperText={errors.name}
              slotProps={{ htmlInput: { maxLength: 60 } }}
            />
            <TextField
              label="Description"
              fullWidth
              multiline
              minRows={2}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              error={Boolean(errors.description)}
              helperText={errors.description}
              slotProps={{ htmlInput: { maxLength: 500 } }}
            />
            <TextField
              label="Image URL"
              placeholder="https://…"
              fullWidth
              value={form.imageUrl}
              onChange={(e) => set('imageUrl', e.target.value)}
              error={Boolean(errors.imageUrl)}
              helperText={errors.imageUrl || 'Optional. Leave empty for no image.'}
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
            />
            <TextField
              label="Display order"
              type="number"
              fullWidth
              value={form.displayOrder}
              onChange={(e) => set('displayOrder', e.target.value)}
              error={Boolean(errors.displayOrder)}
              helperText={errors.displayOrder || 'Lowest first on the menu.'}
              slotProps={{ htmlInput: { min: 0, max: 10000, step: 1, inputMode: 'numeric' } }}
            />
            <Box>
              <FormControlLabel
                control={<Switch checked={form.active} onChange={(e) => set('active', e.target.checked)} />}
                label="Active"
              />
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                {errors.active || 'Inactive categories and their dishes are hidden from customers.'}
              </Typography>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving} sx={{ minWidth: 110 }}>
            {saving ? <CircularProgress size={20} color="inherit" /> : category ? 'Save changes' : 'Add category'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}

export default function AdminCategoriesPage() {
  const { data, error, loading, reload } = useAdminQuery(adminApi.getCategories)
  const categories = data || []

  const [formDialog, setFormDialog] = useState({ key: null, open: false, category: null })
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState(null)
  const [busy, setBusy] = useState(false)

  const openForm = (category) =>
    setFormDialog({ key: category ? `edit-${category.id}-${Date.now()}` : `new-${Date.now()}`, open: true, category })

  const askDelete = (cat) => {
    setDeleteError(null)
    setDeleteTarget(cat)
  }

  const handleDelete = async () => {
    setBusy(true)
    setDeleteError(null)
    try {
      await adminApi.deleteCategory(deleteTarget.id)
      toast.success(`${deleteTarget.name} deleted`)
      setDeleteTarget(null)
      reload()
    } catch (err) {
      setDeleteError(err)
    } finally {
      setBusy(false)
    }
  }

  // CATEGORY_HAS_HISTORY: deleted dishes keep order history, so offer to deactivate instead.
  const handleDeactivate = async () => {
    setBusy(true)
    try {
      await adminApi.updateCategory(deleteTarget.id, { ...toPayload(toForm(deleteTarget)), active: false })
      toast.success(`${deleteTarget.name} deactivated`)
      setDeleteTarget(null)
      reload()
    } catch (err) {
      setDeleteError(err)
    } finally {
      setBusy(false)
    }
  }

  const deleteCode = errorCode(deleteError)

  return (
    <PageTransition>
      <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 }, px: { xs: 2, sm: 3 } }}>
        <AdminPageHeader
          title="Categories"
          subtitle="Group dishes into the sections customers browse"
          actions={
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => openForm(null)}>
              Add category
            </Button>
          }
        />

        {error && <LoadError error={error} onRetry={reload} fallback="Could not load categories." />}

        <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', position: 'relative' }}>
          {loading && <LinearProgress sx={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1 }} />}
          {loading && !data ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : !error && categories.length === 0 ? (
            <EmptyState icon={<CategoryOutlinedIcon />} title="No categories yet">
              Add a category so you can organise dishes.
            </EmptyState>
          ) : (
            <TableContainer>
              <Table sx={{ minWidth: 680 }}>
                <TableHead sx={{ bgcolor: 'brand.softer' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800 }}>Name</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Description</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 800 }}>
                      Order
                    </TableCell>
                    <TableCell align="center" sx={{ fontWeight: 800 }}>
                      Dishes
                    </TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Status</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800 }}>
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {categories.map((cat) => (
                    <TableRow key={cat.id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar
                            src={cat.imageUrl || undefined}
                            alt=""
                            variant="rounded"
                            sx={{ width: 40, height: 40, bgcolor: 'brand.soft', color: 'brand.accent' }}
                          >
                            <CategoryOutlinedIcon fontSize="small" />
                          </Avatar>
                          <Typography variant="body2" sx={{ fontWeight: 800 }}>
                            {cat.name}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 300 }}>
                          {cat.description || '—'}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">{cat.displayOrder}</TableCell>
                      <TableCell align="center">{cat.itemCount ?? 0}</TableCell>
                      <TableCell>
                        <Chip
                          label={cat.active ? 'Active' : 'Inactive'}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            bgcolor: cat.active ? 'brand.successSoft' : 'brand.subtle',
                            color: cat.active ? 'success.main' : 'text.secondary',
                          }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Tooltip title="Edit">
                          <IconButton size="small" aria-label={`Edit ${cat.name}`} onClick={() => openForm(cat)}>
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton
                            size="small"
                            color="error"
                            aria-label={`Delete ${cat.name}`}
                            onClick={() => askDelete(cat)}
                          >
                            <DeleteOutlined fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Card>

        {formDialog.key && (
          <CategoryFormDialog
            key={formDialog.key}
            open={formDialog.open}
            category={formDialog.category}
            onClose={() => setFormDialog((d) => ({ ...d, open: false }))}
            onSaved={() => {
              setFormDialog((d) => ({ ...d, open: false }))
              reload()
            }}
          />
        )}

        <Dialog open={Boolean(deleteTarget)} onClose={busy ? undefined : () => setDeleteTarget(null)} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ fontWeight: 900 }}>Delete {deleteTarget?.name}?</DialogTitle>
          <DialogContent>
            {deleteError ? (
              <Alert severity={deleteCode === 'CATEGORY_HAS_HISTORY' || deleteCode === 'CATEGORY_NOT_EMPTY' ? 'warning' : 'error'}>
                {errorMessage(deleteError, 'Could not delete the category.')}
              </Alert>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Only a category that has never held a dish can be deleted. Otherwise, deactivate it to hide it from
                customers.
              </Typography>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, flexWrap: 'wrap', gap: 1 }}>
            <Button onClick={() => setDeleteTarget(null)} disabled={busy}>
              Close
            </Button>
            {deleteCode === 'CATEGORY_HAS_HISTORY' && deleteTarget?.active ? (
              <Button variant="contained" onClick={handleDeactivate} disabled={busy} sx={{ minWidth: 110 }}>
                {busy ? <CircularProgress size={20} color="inherit" /> : 'Deactivate'}
              </Button>
            ) : (
              !deleteError && (
                <Button variant="contained" color="error" onClick={handleDelete} disabled={busy} sx={{ minWidth: 100 }}>
                  {busy ? <CircularProgress size={20} color="inherit" /> : 'Delete'}
                </Button>
              )
            )}
          </DialogActions>
        </Dialog>
      </Container>
    </PageTransition>
  )
}
