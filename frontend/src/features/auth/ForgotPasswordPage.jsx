import { useState } from 'react'
import { Alert, Button, TextField, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import { authApi } from '../../api/auth'
import { errorMessage } from '../../utils/apiErrors'
import AuthCard from './AuthCard'
import { checkField } from './registerRequest'

/** Asks for an email address and sends a reset link to it. */
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [sentTo, setSentTo] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    const problem = checkField('email', email)
    if (problem) {
      setFieldError(problem)
      return
    }
    setError('')
    setSending(true)
    try {
      await authApi.forgotPassword(email.trim())
      setSentTo(email.trim())
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  if (sentTo) {
    return (
      <AuthCard title="Check your email">
        <Typography variant="body2" sx={{ mb: 2, overflowWrap: 'anywhere' }}>
          If an account uses <strong>{sentTo}</strong>, it will get a link to choose a new password. The link
          works for 30 minutes.
        </Typography>
        <Typography variant="body2" sx={{ mb: 2 }}>
          Kitchen staff: an admin has to approve your request first, then the email is sent.
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          No email after a few minutes? Check your spam folder and that the address is right.
        </Typography>
        <Button fullWidth variant="outlined" onClick={() => setSentTo('')} sx={{ mb: 1.5 }}>
          Try again
        </Button>
        <Button fullWidth component={Link} to="/login">
          Back to login
        </Button>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Forgot password?" subtitle="For customers and staff. Enter your account email to get a reset link.">
      {error && (
        <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>
          {error}
        </Alert>
      )}
      <form onSubmit={submit} noValidate>
        <TextField
          fullWidth
          required
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setFieldError('')
          }}
          error={Boolean(fieldError)}
          helperText={fieldError}
          sx={{ mb: 3 }}
        />
        <Button fullWidth type="submit" variant="contained" size="large" disabled={sending} sx={{ py: 1.3, fontWeight: 800 }}>
          {sending ? 'Sending…' : 'Send reset link'}
        </Button>
      </form>
      <Button fullWidth component={Link} to="/login" sx={{ mt: 1.5 }}>
        Back to login
      </Button>
    </AuthCard>
  )
}
