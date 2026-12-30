import { useEffect, useState } from 'react'
import { Alert, Button } from '@mui/material'
import toast from 'react-hot-toast'
import { authApi } from '../api/auth'
import { useAuth } from '../hooks/useAuth'
import { errorMessage } from '../utils/apiErrors'

/**
 * Asks a customer or admin to verify their email address, with a button for a new link. The backend decides
 * who has to (`mustVerifyEmail`); it is always false while emails are switched off.
 */
export default function VerifyEmailBanner() {
  const { user, isAdmin, refreshUser } = useAuth()
  const [sending, setSending] = useState(false)
  const mustVerify = Boolean(user?.mustVerifyEmail)

  // The link usually opens in another tab, so look again when the customer comes back to this one.
  useEffect(() => {
    if (!mustVerify) return undefined
    const check = async () => {
      try {
        const current = await authApi.getCurrentUser()
        if (!current.mustVerifyEmail) await refreshUser()
      } catch {
        // Keep the banner; the next visit to this tab tries again.
      }
    }
    window.addEventListener('focus', check)
    return () => window.removeEventListener('focus', check)
  }, [mustVerify, refreshUser])

  if (!mustVerify) return null

  const resend = async () => {
    setSending(true)
    try {
      toast.success(await authApi.resendVerification())
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <Alert
      severity="warning"
      sx={{ borderRadius: 0, px: { xs: 2, md: 4 }, overflowWrap: 'anywhere' }}
      action={
        <Button color="inherit" size="small" onClick={resend} disabled={sending} sx={{ whiteSpace: 'nowrap' }}>
          {sending ? 'Sending…' : 'Resend email'}
        </Button>
      }
    >
      Verify your email {isAdmin ? 'so you can reset your password if you forget it' : 'to place orders'}. We sent a link to <strong>{user.email}</strong>.
    </Alert>
  )
}
