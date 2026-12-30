// Kitchen staff who forgot their password. The reset email goes out only when an admin approves.
import { useState } from 'react'
import { Alert, Box, Button, Card, CircularProgress, Container, TextField, Typography } from '@mui/material'
import LockResetIcon from '@mui/icons-material/LockReset'
import toast from 'react-hot-toast'
import { useOutletContext } from 'react-router-dom'
import { adminApi } from '../../api/admin'
import PageTransition from '../../components/PageTransition'
import { isPlaceholderEmail } from '../../utils/email'
import { AdminPageHeader, EmptyState, LoadError } from './AdminBits'
import { errorCode, errorMessage, fieldErrorMap, formatDateTime } from './adminUtils'

function RequestCard({ request, onDecided }) {
  const [email, setEmail] = useState(request.email)
  const [emailError, setEmailError] = useState('')
  const [busy, setBusy] = useState(false)
  const placeholder = isPlaceholderEmail(email)

  const decide = async (action, message) => {
    setBusy(true)
    try {
      await action()
      toast.success(message)
      onDecided()
    } catch (err) {
      setBusy(false)
      const problem = errorCode(err) === 'EMAIL_TAKEN' ? errorMessage(err) : fieldErrorMap(err).email
      if (problem) {
        setEmailError(problem)
      } else {
        toast.error(errorMessage(err))
        // Another admin may have decided already.
        if (err.response?.status === 404) onDecided()
      }
    }
  }

  const approve = (event) => {
    event.preventDefault()
    decide(() => adminApi.approvePasswordRequest(request.id, email.trim()), `Reset link sent to ${email.trim()}`)
  }

  return (
    <Card
      component="form"
      onSubmit={approve}
      noValidate
      aria-label={`Request from ${request.fullName}`}
      sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', p: { xs: 2, sm: 3 } }}
    >
      <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
        {request.fullName}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Username: {request.username} · Asked {formatDateTime(request.requestedAt)}
      </Typography>
      <TextField
        fullWidth
        required
        size="small"
        type="email"
        label="Send the link to"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value)
          setEmailError('')
        }}
        error={Boolean(emailError) || placeholder}
        helperText={
          emailError ||
          (placeholder
            ? 'This is a placeholder address. Enter the real email address of this staff member.'
            : 'If you change the address, it is saved to the account.')
        }
        sx={{ mb: 2 }}
      />
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, flexWrap: 'wrap' }}>
        <Button
          color="error"
          disabled={busy}
          onClick={() => decide(() => adminApi.rejectPasswordRequest(request.id), 'Request rejected')}
        >
          Reject
        </Button>
        <Button type="submit" variant="contained" disabled={busy || placeholder || !email.trim()}>
          Approve and send link
        </Button>
      </Box>
    </Card>
  )
}

export default function AdminPasswordRequestsPage() {
  // Loaded by AdminLayout, which also shows the number of requests in the menu.
  const { data, error, reload } = useOutletContext()

  return (
    <PageTransition>
      <Container maxWidth="md" sx={{ py: { xs: 3, sm: 5 }, px: { xs: 2, sm: 3 } }}>
        <AdminPageHeader title="Password requests" subtitle="Kitchen staff who forgot their password" />
        <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
          Approve only if you know the staff member really asked. The link lets them choose a new password and works for
          30 minutes.
        </Alert>

        {error && <LoadError error={error} onRetry={reload} fallback="Could not load the requests." />}
        {!data && !error && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        )}
        {data?.length === 0 && (
          <EmptyState icon={<LockResetIcon />} title="No open requests">
            Requests from the &quot;Forgot password?&quot; page show up here.
          </EmptyState>
        )}
        <Box sx={{ display: 'grid', gap: 2 }}>
          {data?.map((request) => (
            <RequestCard key={request.id} request={request} onDecided={reload} />
          ))}
        </Box>
      </Container>
    </PageTransition>
  )
}
