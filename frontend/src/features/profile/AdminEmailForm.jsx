import { useState } from 'react'
import { Alert, Box, Button, TextField, Typography } from '@mui/material'
import toast from 'react-hot-toast'
import { adminApi } from '../../api/admin'
import { useAuth } from '../../hooks/useAuth'
import { errorCode, errorMessage, splitFieldErrors } from '../../utils/apiErrors'
import { isPlaceholderEmail } from '../../utils/email'

/** The admin's own email address, which is where their "forgot password" link goes. */
export default function AdminEmailForm() {
  const { user, refreshUser } = useAuth()
  const [form, setForm] = useState({ email: user.email, currentPassword: '' })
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
      const updated = await adminApi.changeOwnEmail({ email: form.email.trim(), currentPassword: form.currentPassword })
      await refreshUser()
      setForm({ email: updated.email, currentPassword: '' })
      toast.success(updated.mustVerifyEmail ? 'Email saved. Open the link we sent you to verify it.' : 'Email saved')
    } catch (err) {
      const { mapped } = splitFieldErrors(err, ['email', 'currentPassword'])
      if (errorCode(err) === 'EMAIL_TAKEN') mapped.email = errorMessage(err)
      if (errorCode(err) === 'WRONG_PASSWORD') mapped.currentPassword = errorMessage(err)
      setErrors(mapped)
      if (!Object.keys(mapped).length) toast.error(errorMessage(err, 'Could not change the email'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Box component="form" onSubmit={submit} noValidate sx={{ mt: 3, maxWidth: 440 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1 }}>
        Recovery email
      </Typography>
      {isPlaceholderEmail(user.email) && (
        <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
          This is a placeholder address. Add your real email, or you cannot reset your password if you forget it.
        </Alert>
      )}
      <TextField
        fullWidth
        required
        label="Email"
        type="email"
        autoComplete="email"
        value={form.email}
        onChange={change('email')}
        error={Boolean(errors.email)}
        helperText={errors.email || 'Your "Forgot password?" link is sent here'}
        sx={{ mb: 2 }}
      />
      <TextField
        fullWidth
        required
        label="Current password"
        type="password"
        autoComplete="current-password"
        value={form.currentPassword}
        onChange={change('currentPassword')}
        error={Boolean(errors.currentPassword)}
        helperText={errors.currentPassword}
        sx={{ mb: 2 }}
      />
      <Button
        type="submit"
        variant="contained"
        disabled={saving || !form.currentPassword || form.email.trim() === user.email}
      >
        {saving ? 'Saving…' : 'Save email'}
      </Button>
    </Box>
  )
}
