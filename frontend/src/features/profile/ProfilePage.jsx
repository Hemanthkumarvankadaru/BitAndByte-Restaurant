import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import AddIcon from '@mui/icons-material/Add'
import LockResetIcon from '@mui/icons-material/LockReset'
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined'
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined'
import toast from 'react-hot-toast'
import { useAuth } from '../../hooks/useAuth'
import { authApi } from '../../api/auth'
import { addressesApi } from '../../api/addresses'
import AddressFormDialog from '../../components/AddressFormDialog'
import PageTransition from '../../components/PageTransition'
import { fromAddressResponse } from '../../utils/addressForm'
import { errorMessage, splitFieldErrors } from '../../utils/apiErrors'
import AdminEmailForm from './AdminEmailForm'

const PROFILE_FIELDS = ['fullName', 'email', 'phone', 'age', 'gender']
const PASSWORD_FIELDS = ['currentPassword', 'newPassword']
const GENDERS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
]

/**
 * Account settings. Customers edit their profile and addresses; staff accounts (admin, kitchen)
 * only change their password, because /api/profile and /api/addresses are customer-only.
 */
export default function ProfilePage() {
  const { isCustomer } = useAuth()
  const tabs = isCustomer
    ? [
        { key: 'profile', label: 'Profile', icon: <PersonOutlineIcon /> },
        { key: 'addresses', label: 'Addresses', icon: <HomeOutlinedIcon /> },
        { key: 'security', label: 'Security', icon: <LockResetIcon /> },
      ]
    : [
        { key: 'profile', label: 'Account', icon: <PersonOutlineIcon /> },
        { key: 'security', label: 'Security', icon: <LockResetIcon /> },
      ]
  const [tab, setTab] = useState('profile')

  return (
    <PageTransition>
      <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
        <Typography variant="h4" sx={{ fontWeight: 900, mb: 1, fontSize: { xs: '1.6rem', md: '2.125rem' } }}>
          Account settings
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {isCustomer ? 'Manage your details, delivery addresses and password' : 'Your staff account and password'}
        </Typography>

        <Tabs
          value={tab}
          onChange={(_, value) => setTab(value)}
          variant="scrollable"
          allowScrollButtonsMobile
          sx={{ mb: 4, borderBottom: '1px solid', borderBottomColor: 'divider' }}
        >
          {tabs.map((t) => (
            <Tab key={t.key} value={t.key} icon={t.icon} iconPosition="start" label={t.label} sx={{ fontWeight: 700 }} />
          ))}
        </Tabs>

        {tab === 'profile' && (isCustomer ? <CustomerProfileForm /> : <StaffAccountCard />)}
        {tab === 'addresses' && isCustomer && <AddressesPanel />}
        {tab === 'security' && <PasswordForm />}
      </Container>
    </PageTransition>
  )
}

function StaffAccountCard() {
  const { user, isAdmin } = useAuth()
  return (
    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', p: 3 }}>
      <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
        {user?.fullName}
      </Typography>
      <Typography variant="body2" color="text.secondary">Username: {user?.username}</Typography>
      <Typography variant="body2" color="text.secondary">Email: {user?.email}</Typography>
      <Chip label={user?.role} size="small" sx={{ mt: 2, fontWeight: 700 }} />
      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
        Staff account details are managed by the restaurant. You can change your password under Security.
      </Typography>
      {isAdmin && <AdminEmailForm />}
    </Card>
  )
}

function CustomerProfileForm() {
  const { user, refreshUser } = useAuth()
  const [form, setForm] = useState(() => ({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    age: user?.age ? String(user.age) : '',
    gender: user?.gender || '',
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const change = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      await authApi.updateProfile({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        age: form.age === '' ? null : Number.parseInt(form.age, 10),
        gender: form.gender || null,
      })
      await refreshUser()
      setErrors({})
      toast.success('Profile updated')
    } catch (err) {
      const { mapped } = splitFieldErrors(err, PROFILE_FIELDS)
      setErrors(mapped)
      if (!Object.keys(mapped).length) toast.error(errorMessage(err, 'Could not update the profile'))
    } finally {
      setSaving(false)
    }
  }

  const text = (name, label, props = {}) => (
    <TextField
      fullWidth
      label={label}
      value={form[name]}
      onChange={change(name)}
      error={Boolean(errors[name])}
      helperText={errors[name]}
      {...props}
    />
  )

  return (
    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', p: { xs: 2, sm: 3 } }}>
      <form onSubmit={submit} noValidate>
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
          Personal details
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>{text('fullName', 'Full name', { required: true })}</Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth label="Username" value={user?.username || ''} disabled helperText="Username cannot be changed" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>{text('email', 'Email', { required: true, type: 'email' })}</Grid>
          <Grid size={{ xs: 12, sm: 6 }}>{text('phone', 'Phone', { required: true })}</Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            {text('age', 'Age', { required: true, type: 'number', slotProps: { htmlInput: { min: 13, max: 120 } } })}
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl fullWidth required error={Boolean(errors.gender)}>
              <InputLabel id="profile-gender">Gender</InputLabel>
              <Select labelId="profile-gender" label="Gender" value={form.gender} onChange={change('gender')}>
                {GENDERS.map((g) => (
                  <MenuItem key={g.value} value={g.value}>
                    {g.label}
                  </MenuItem>
                ))}
              </Select>
              {errors.gender && <FormHelperText>{errors.gender}</FormHelperText>}
            </FormControl>
          </Grid>
        </Grid>
        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
          <Button type="submit" variant="contained" disabled={saving} sx={{ px: 3 }}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </Box>
      </form>
    </Card>
  )
}

function AddressesPanel() {
  const [addresses, setAddresses] = useState(null)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState(null) // null | { address } (address null = new)
  const [toDelete, setToDelete] = useState(null)

  const load = useCallback(async () => {
    try {
      setAddresses((await addressesApi.getAddresses()) || [])
      setError('')
    } catch (err) {
      setAddresses([])
      setError(errorMessage(err, 'Could not load your addresses'))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const save = async (body) => {
    if (dialog.address) {
      await addressesApi.updateAddress(dialog.address.id, body)
      toast.success('Address updated')
    } else {
      await addressesApi.createAddress(body)
      toast.success('Address added')
    }
    setDialog(null)
    load()
  }

  const makeDefault = async (address) => {
    try {
      await addressesApi.updateAddress(address.id, { ...fromAddressResponse(address), defaultAddress: true })
      toast.success(`${address.label || 'Address'} is now your default`)
      load()
    } catch (err) {
      toast.error(errorMessage(err, 'Could not change the default address'))
    }
  }

  const confirmDelete = async () => {
    try {
      await addressesApi.deleteAddress(toDelete.id)
      toast.success('Address deleted')
      load()
    } catch (err) {
      toast.error(errorMessage(err, 'Could not delete the address'))
    } finally {
      setToDelete(null)
    }
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, gap: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>
          Delivery addresses
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialog({ address: null })}>
          Add address
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {addresses?.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
          <Typography variant="body1" color="text.secondary">
            No saved addresses yet. Add one to check out faster.
          </Typography>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {(addresses || []).map((addr) => (
            <Grid size={{ xs: 12, sm: 6 }} key={addr.id}>
              <Card
                sx={{
                  borderRadius: 3,
                  border: '1px solid',
                  borderColor: addr.defaultAddress ? 'primary.main' : 'divider',
                  p: 2.5,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                      {addr.label || 'Address'}
                    </Typography>
                    {addr.defaultAddress && <Chip label="Default" size="small" sx={{ bgcolor: 'brand.soft', fontWeight: 700 }} />}
                  </Box>
                  <Box>
                    <IconButton size="small" aria-label={`Edit ${addr.label || 'address'}`} onClick={() => setDialog({ address: addr })}>
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" color="error" aria-label={`Delete ${addr.label || 'address'}`} onClick={() => setToDelete(addr)}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1, lineHeight: 1.6 }}>
                  {addr.street}, {addr.city}, {addr.state} - {addr.pincode}
                </Typography>
                {addr.landmark && (
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                    Landmark: {addr.landmark}
                  </Typography>
                )}
                {!addr.defaultAddress && (
                  <Button size="small" sx={{ alignSelf: 'flex-start', mt: 1, px: 0 }} onClick={() => makeDefault(addr)}>
                    Make default
                  </Button>
                )}
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {dialog && (
        <AddressFormDialog
          key={dialog.address?.id ?? 'new'}
          open
          title={dialog.address ? 'Edit address' : 'Add address'}
          initial={dialog.address ? fromAddressResponse(dialog.address) : { ...fromAddressResponse({}), label: 'Home', defaultAddress: addresses?.length === 0 }}
          onClose={() => setDialog(null)}
          onSubmit={save}
        />
      )}

      <Dialog open={Boolean(toDelete)} onClose={() => setToDelete(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Delete this address?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            {toDelete?.street}, {toDelete?.city}. Past orders keep their own copy of the address.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToDelete(null)}>Keep</Button>
          <Button color="error" variant="contained" onClick={confirmDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

function PasswordForm() {
  const { user, login } = useAuth()
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const change = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,64}$/.test(form.newPassword)) {
      setErrors({ newPassword: '8 to 64 characters with a letter and a digit' })
      return
    }
    setSaving(true)
    try {
      await authApi.changePassword(form)
      // The backend signs out every session, this one included; log straight back in here.
      await login({ usernameOrEmail: user.username, password: form.newPassword })
      setForm({ currentPassword: '', newPassword: '' })
      setErrors({})
      toast.success('Password changed. Other devices have been signed out.')
    } catch (err) {
      const { mapped } = splitFieldErrors(err, PASSWORD_FIELDS)
      if (err.response?.data?.error === 'WRONG_PASSWORD') mapped.currentPassword = err.response.data.message
      if (err.response?.data?.error === 'SAME_PASSWORD') mapped.newPassword = err.response.data.message
      setErrors(mapped)
      if (!Object.keys(mapped).length) toast.error(errorMessage(err, 'Could not change the password'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', p: { xs: 2, sm: 3 }, maxWidth: 500 }}>
      <form onSubmit={submit} noValidate>
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
          Change password
        </Typography>
        <TextField
          fullWidth
          label="Current password"
          type="password"
          autoComplete="current-password"
          required
          value={form.currentPassword}
          onChange={change('currentPassword')}
          error={Boolean(errors.currentPassword)}
          helperText={errors.currentPassword}
          sx={{ mb: 2 }}
        />
        <TextField
          fullWidth
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          value={form.newPassword}
          onChange={change('newPassword')}
          error={Boolean(errors.newPassword)}
          helperText={errors.newPassword || '8 to 64 characters, with at least one letter and one digit'}
          sx={{ mb: 3 }}
        />
        <Button type="submit" variant="contained" disabled={saving || !form.currentPassword} sx={{ px: 3 }}>
          {saving ? 'Updating…' : 'Update password'}
        </Button>
      </form>
    </Card>
  )
}
