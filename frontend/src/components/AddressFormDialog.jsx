import { useState } from 'react'
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  TextField,
} from '@mui/material'
import { ADDRESS_FIELDS, EMPTY_ADDRESS, toAddressRequest, validateAddress } from '../utils/addressForm'
import { errorMessage, splitFieldErrors } from '../utils/apiErrors'

/**
 * Add or edit a delivery address. `onSubmit(body)` must call the API and throw the axios error
 * on failure; field errors from the server are shown next to the inputs.
 * Mount it with a `key` per address so the form starts from `initial`.
 */
export default function AddressFormDialog({ open, title = 'Add delivery address', initial, onClose, onSubmit }) {
  const [form, setForm] = useState(initial || EMPTY_ADDRESS)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const change = (field) => (event) => {
    const value = field === 'defaultAddress' ? event.target.checked : event.target.value
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    const found = validateAddress(form)
    setErrors(found)
    if (Object.keys(found).length) {
      return
    }
    setSaving(true)
    try {
      await onSubmit(toAddressRequest(form))
    } catch (err) {
      const { mapped, unmatched } = splitFieldErrors(err, ADDRESS_FIELDS)
      setErrors(mapped)
      if (unmatched.length || !Object.keys(mapped).length) {
        setFormError(unmatched.join('. ') || errorMessage(err, 'Could not save the address'))
      }
    } finally {
      setSaving(false)
    }
  }

  const field = (name, label, props = {}) => (
    <TextField
      fullWidth
      label={label}
      value={form[name]}
      onChange={change(name)}
      error={Boolean(errors[name])}
      helperText={errors[name]}
      slotProps={{ htmlInput: { 'aria-label': label } }}
      {...props}
    />
  )

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle sx={{ fontWeight: 800 }}>{title}</DialogTitle>
        <DialogContent>
          {formError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {formError}
            </Alert>
          )}
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid size={{ xs: 12 }}>{field('street', 'Street address / flat no.', { required: true })}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{field('city', 'City', { required: true })}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{field('state', 'State', { required: true })}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              {field('pincode', 'Pincode', {
                required: true,
                slotProps: { htmlInput: { 'aria-label': 'Pincode', inputMode: 'numeric', maxLength: 6 } },
              })}
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{field('label', 'Label (Home, Work)')}</Grid>
            <Grid size={{ xs: 12 }}>{field('landmark', 'Landmark (optional)')}</Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={<Checkbox checked={form.defaultAddress} onChange={change('defaultAddress')} />}
                label="Use as my default address"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving} sx={{ fontWeight: 700 }}>
            {saving ? 'Saving…' : 'Save address'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
