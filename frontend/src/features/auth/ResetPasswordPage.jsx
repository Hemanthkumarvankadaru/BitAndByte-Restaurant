import { useState } from 'react'
import { Alert, Button, IconButton, InputAdornment, TextField } from '@mui/material'
import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'
import toast from 'react-hot-toast'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { authApi } from '../../api/auth'
import { useAuth } from '../../hooks/useAuth'
import { errorCode, errorMessage, splitFieldErrors } from '../../utils/apiErrors'
import AuthCard from './AuthCard'
import { tokenFromHash } from './linkToken'
import { checkField } from './registerRequest'

/** Opened from the "forgot password" email. Sets a new password, then sends the customer to login. */
export default function ResetPasswordPage() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const token = tokenFromHash(useLocation().hash)

  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldError, setFieldError] = useState('')
  const [error, setError] = useState('')
  const [linkDead, setLinkDead] = useState(false)
  const [saving, setSaving] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    const problem = checkField('password', password)
    if (problem) {
      setFieldError(problem)
      return
    }
    setError('')
    setSaving(true)
    try {
      await authApi.resetPassword(token, password)
      // The backend ended every session, so drop the one stored in this browser too.
      await logout()
      toast.success('Password changed. Please log in with your new password.')
      navigate('/login', { replace: true })
    } catch (err) {
      const { mapped } = splitFieldErrors(err, ['newPassword'])
      if (mapped.newPassword) {
        setFieldError(mapped.newPassword)
      } else {
        setLinkDead(errorCode(err) === 'INVALID_RESET_TOKEN')
        setError(errorMessage(err))
      }
      setSaving(false)
    }
  }

  if (!token || linkDead) {
    return (
      <AuthCard title="Link not valid">
        <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>
          {error || 'This reset link is incomplete. Open the link from your email again, or ask for a new one.'}
        </Alert>
        <Button fullWidth variant="contained" component={Link} to="/forgot-password">
          Get a new link
        </Button>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Choose a new password" subtitle="You will be signed out on all your devices">
      {error && (
        <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>
          {error}
        </Alert>
      )}
      <form onSubmit={submit} noValidate>
        <TextField
          fullWidth
          required
          label="New password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            setFieldError('')
          }}
          error={Boolean(fieldError)}
          helperText={fieldError || '8 to 64 characters, with at least one letter and one digit'}
          sx={{ mb: 3 }}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() => setShowPassword(!showPassword)}
                    edge="end"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
        <Button fullWidth type="submit" variant="contained" size="large" disabled={saving} sx={{ py: 1.3, fontWeight: 800 }}>
          {saving ? 'Saving…' : 'Change password'}
        </Button>
      </form>
    </AuthCard>
  )
}
