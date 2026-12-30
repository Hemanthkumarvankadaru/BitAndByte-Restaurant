import { useState } from 'react'
import {
  Box,
  Container,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  InputAdornment,
  IconButton,
  Alert,
} from '@mui/material'
import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'
import FastfoodIcon from '@mui/icons-material/Fastfood'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { canRoleOpen, homePathFor } from '../../routes/homePath'
import { useAuth } from '../../hooks/useAuth'
import PageTransition from '../../components/PageTransition'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Full return path (with query and hash) set by the route guards or the cart.
  const fromLocation = location.state?.from
  const from = fromLocation ? `${fromLocation.pathname}${fromLocation.search || ''}${fromLocation.hash || ''}` : null

  const [usernameOrEmail, setUsernameOrEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!usernameOrEmail.trim() || !password) {
      setError('Please enter your username/email and password.')
      return
    }

    try {
      setLoading(true)
      setError('')
      const user = await login({ usernameOrEmail: usernameOrEmail.trim(), password })
      toast.success(`Welcome back, ${user.fullName || user.username}!`)
      const target = from && canRoleOpen(user.role, fromLocation.pathname) ? from : homePathFor(user.role)
      navigate(target, { replace: true })
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid username or password'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageTransition>
      <Container maxWidth="xs" sx={{ py: { xs: 6, md: 6 } }}>
        <Card
          sx={{
            borderRadius: 4,
            boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
            border: '1px solid', borderColor: 'divider',
            bgcolor: 'background.paper'
          }}
        >
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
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
                  boxShadow: '0 4px 12px rgba(255,193,7,0.4)',
                }}
              >
                <FastfoodIcon sx={{ color: 'brand.onYellow', fontSize: 26 }} />
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 900 }}>
                Welcome Back
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Log in to order your favorite dishes
              </Typography>
            </Box>

            {error && (
              <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              <TextField
                fullWidth
                label="Username or Email"
                value={usernameOrEmail}
                onChange={(e) => setUsernameOrEmail(e.target.value)}
                autoComplete="username"
                sx={{ mb: 2 }}
                required
              />

              <TextField
                fullWidth
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                sx={{ mb: 1 }}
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

              <Box sx={{ textAlign: 'right', mb: 2 }}>
                <Typography
                  component={Link}
                  to="/forgot-password"
                  variant="body2"
                  sx={{ color: 'text.secondary', fontWeight: 600, textDecoration: 'underline' }}
                >
                  Forgot password?
                </Typography>
              </Box>

              <Button
                fullWidth
                type="submit"
                variant="contained"
                color="primary"
                size="large"
                disabled={loading}
                sx={{
                  py: 1.3,
                  fontWeight: 800,
                  fontSize: '1rem',
                  boxShadow: '0 4px 12px rgba(255,193,7,0.4)',
                }}
              >
                {loading ? 'Logging in...' : 'Sign In'}
              </Button>
            </form>
            <Box sx={{ textAlign: 'center', mt: 3 }}>
              <Typography variant="body2" color="text.secondary">
                Don&apos;t have an account yet?{' '}
                <Link to="/register" state={location.state} style={{ color: 'inherit', fontWeight: 700, textDecoration: 'underline' }}>
                  Sign up
                </Link>
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </PageTransition>
  )
}
