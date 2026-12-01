import { Navigate, useLocation } from 'react-router-dom'
import { Box, CircularProgress } from '@mui/material'
import { useAuth } from '../hooks/useAuth'
import { homePathFor } from './homePath'

/**
 * Renders children only for the given role(s). Guests go to login with a return path; a user
 * with another role goes to their own start page (admin dashboard, kitchen display, home).
 */
export default function RequireRole({ role, children }) {
  const { user, loading, isAuthenticated } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress sx={{ color: 'primary.main' }} aria-label="Loading" />
      </Box>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  const allowedRoles = Array.isArray(role) ? role : [role]
  if (!allowedRoles.includes(user?.role)) {
    return <Navigate to={homePathFor(user?.role)} replace />
  }

  return children
}
