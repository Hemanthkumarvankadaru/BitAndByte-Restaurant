import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  FormControl,
  FormHelperText,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from '@mui/material'
import FastfoodIcon from '@mui/icons-material/Fastfood'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../../hooks/useAuth'
import PageTransition from '../../components/PageTransition'
import { canRoleOpen } from '../../routes/homePath'
import {
  EMPTY_REGISTER_FORM,
  REGISTER_STEPS,
  firstStepWithError,
  mapFieldErrors,
  toRegisterRequest,
  validateStep,
} from './registerRequest'

const GENDERS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
]

/** Customer sign-up in three steps: account, about you, first delivery address. */
export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const fromLocation = location.state?.from

  const [step, setStep] = useState(0)
  const [form, setForm] = useState(EMPTY_REGISTER_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const lastStep = REGISTER_STEPS.length - 1

  const change = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  const next = () => {
    const errors = validateStep(step, form)
    setFieldErrors(errors)
    if (Object.keys(errors).length === 0) {
      setError('')
      setStep((s) => s + 1)
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    if (step < lastStep) {
      next()
      return
    }
    const errors = validateStep(step, form)
    setFieldErrors(errors)
    if (Object.keys(errors).length) return

    setError('')
    setLoading(true)
    try {
      const user = await register(toRegisterRequest(form))
      toast.success(`Account created! Welcome, ${user.fullName || user.username}!`)
      const back = fromLocation && canRoleOpen(user.role, fromLocation.pathname)
        ? `${fromLocation.pathname}${fromLocation.search || ''}`
        : '/'
      navigate(back, { replace: true })
    } catch (err) {
      const data = err.response?.data
      if (data?.fieldErrors?.length) {
        const { mapped, unmatched } = mapFieldErrors(data.fieldErrors)
        setFieldErrors(mapped)
        const stepWithError = firstStepWithError(mapped)
        if (stepWithError >= 0) setStep(stepWithError)
        // Anything without an input on this form still has to reach the user.
        if (unmatched.length) setError(unmatched.join('. '))
      } else {
        // e.g. 409 "username/email/phone already registered": send them back to the account step.
        setError(data?.message || 'Could not create the account. Please check your details.')
        if (err.response?.status === 409) setStep(0)
      }
    } finally {
      setLoading(false)
    }
  }

  const text = (name, label, props = {}) => (
    <TextField
      fullWidth
      label={label}
      value={form[name]}
      onChange={change(name)}
      error={Boolean(fieldErrors[name])}
      helperText={fieldErrors[name]}
      {...props}
    />
  )

  return (
    <PageTransition>
      <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
        <Card sx={{ borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 5 } }}>
            <Box sx={{ textAlign: 'center', mb: 3 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '12px',
                  bgcolor: 'primary.main',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 1.5,
                }}
              >
                <FastfoodIcon sx={{ color: 'brand.onYellow', fontSize: 26 }} />
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 900, fontSize: { xs: '1.6rem', sm: '2.125rem' } }}>
                Join BitAndByte
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Create an account to order in a few taps
              </Typography>
            </Box>

            <Stepper activeStep={step} alternativeLabel sx={{ mb: 4 }}>
              {REGISTER_STEPS.map((s, index) => (
                <Step key={s.label} completed={index < step}>
                  <StepLabel error={s.fields.some((f) => fieldErrors[f])}>{s.label}</StepLabel>
                </Step>
              ))}
            </Stepper>

            {error && (
              <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
                {error}
              </Alert>
            )}

            <form onSubmit={submit} noValidate>
              {step === 0 && (
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>{text('fullName', 'Full name', { required: true, autoComplete: 'name' })}</Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>{text('username', 'Username', { required: true, autoComplete: 'username' })}</Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    {text('email', 'Email address', { required: true, type: 'email', autoComplete: 'email' })}
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    {text('phone', 'Mobile number (10 digits)', { required: true, autoComplete: 'tel', placeholder: '9876543210' })}
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    {text('password', 'Password', {
                      required: true,
                      type: 'password',
                      autoComplete: 'new-password',
                      helperText: fieldErrors.password || '8 to 64 characters, with at least one letter and one digit',
                    })}
                  </Grid>
                </Grid>
              )}

              {step === 1 && (
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    {text('age', 'Age', { required: true, type: 'number', slotProps: { htmlInput: { min: 13, max: 120 } } })}
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl fullWidth required error={Boolean(fieldErrors.gender)}>
                      <InputLabel id="gender-label">Gender</InputLabel>
                      <Select labelId="gender-label" value={form.gender} label="Gender" onChange={change('gender')}>
                        {GENDERS.map((g) => (
                          <MenuItem key={g.value} value={g.value}>
                            {g.label}
                          </MenuItem>
                        ))}
                      </Select>
                      {fieldErrors.gender && <FormHelperText>{fieldErrors.gender}</FormHelperText>}
                    </FormControl>
                  </Grid>
                </Grid>
              )}

              {step === 2 && (
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12 }}>
                    {text('street', 'Street address / flat / building', { required: true, autoComplete: 'street-address' })}
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>{text('city', 'City', { required: true, autoComplete: 'address-level2' })}</Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>{text('state', 'State', { required: true, autoComplete: 'address-level1' })}</Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    {text('pincode', 'Pincode', { required: true, autoComplete: 'postal-code', placeholder: '500034' })}
                  </Grid>
                  <Grid size={{ xs: 12 }}>{text('landmark', 'Landmark (optional)')}</Grid>
                </Grid>
              )}

              <Box sx={{ display: 'flex', gap: 2, mt: 4 }}>
                {step > 0 && (
                  <Button variant="outlined" onClick={() => setStep((s) => s - 1)} disabled={loading} sx={{ flex: 1 }}>
                    Back
                  </Button>
                )}
                <Button type="submit" variant="contained" size="large" disabled={loading} sx={{ flex: 2, fontWeight: 800 }}>
                  {step < lastStep ? 'Next' : loading ? 'Creating account…' : 'Create account'}
                </Button>
              </Box>
            </form>

            <Box sx={{ textAlign: 'center', mt: 3 }}>
              <Typography variant="body2" color="text.secondary">
                Already registered?{' '}
                <Link to="/login" state={location.state} style={{ color: 'inherit', fontWeight: 700, textDecoration: 'underline' }}>
                  Sign in
                </Link>
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </PageTransition>
  )
}
