import { useEffect, useRef, useState } from 'react'
import { Alert, Box, Button, CircularProgress } from '@mui/material'
import { Link, useLocation } from 'react-router-dom'
import { authApi } from '../../api/auth'
import { useAuth } from '../../hooks/useAuth'
import { homePathFor } from '../../routes/homePath'
import { errorMessage } from '../../utils/apiErrors'
import AuthCard from './AuthCard'
import { tokenFromHash } from './linkToken'

const INCOMPLETE = 'This link is incomplete. Open the link from your email again.'

/** Opened from the verification email. Confirms the address as soon as the page loads. */
export default function VerifyEmailPage() {
  const { user, isAuthenticated, loading, refreshUser } = useAuth()
  const token = tokenFromHash(useLocation().hash)
  const [state, setState] = useState(token ? { status: 'checking' } : { status: 'failed', message: INCOMPLETE })
  const started = useRef(false)

  useEffect(() => {
    // Wait for the stored session, so the "verify your email" banner can be refreshed afterwards.
    if (!token || loading || started.current) return
    started.current = true
    const verify = async () => {
      try {
        await authApi.verifyEmail(token)
        if (isAuthenticated) await refreshUser()
        setState({ status: 'done' })
      } catch (err) {
        setState({ status: 'failed', message: errorMessage(err) })
      }
    }
    verify()
  }, [token, loading, isAuthenticated, refreshUser])

  if (state.status === 'checking') {
    return (
      <AuthCard title="Verifying your email">
        <Box sx={{ textAlign: 'center' }} role="status" aria-label="Verifying">
          <CircularProgress />
        </Box>
      </AuthCard>
    )
  }

  if (state.status === 'failed') {
    return (
      <AuthCard title="Link not valid">
        <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>
          {state.message}
        </Alert>
        {isAuthenticated ? (
          <Button fullWidth variant="contained" component={Link} to={homePathFor(user?.role)}>
            Continue
          </Button>
        ) : (
          <Button fullWidth variant="contained" component={Link} to="/login">
            Log in to get a new link
          </Button>
        )}
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Email verified" subtitle="Thank you. Your email address is confirmed.">
      <Button fullWidth variant="contained" component={Link} to={isAuthenticated ? homePathFor(user?.role) : '/login'}>
        {isAuthenticated ? 'Continue' : 'Log in'}
      </Button>
    </AuthCard>
  )
}
