// 404 page shown when user lands on an unknown route
import { Box, Typography, Button } from '@mui/material'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import SearchOffIcon from '@mui/icons-material/SearchOff'

export default function NotFoundPage() {
  return (
    <Box
      sx={{
        minHeight: '70vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        px: 3,
      }}
    >
      {/* Animated icon */}
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 180, damping: 14 }}
      >
        <Box
          sx={{
            width: 120,
            height: 120,
            borderRadius: '50%',
            bgcolor: 'brand.soft',
            border: '3px solid', borderColor: 'primary.main',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 3,
          }}
        >
          <SearchOffIcon sx={{ fontSize: 56, color: 'brand.accent' }} />
        </Box>
      </motion.div>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.4 }}
      >
        <Typography
          variant="h1"
          sx={{ fontWeight: 900, fontSize: { xs: '4rem', md: '6rem' }, color: 'primary.main', lineHeight: 1 }}
        >
          404
        </Typography>
        <Typography variant="h5" sx={{ fontWeight: 800, mt: 1, mb: 1, color: 'text.primary' }}>
          Page not found
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 420 }}>
          Looks like this page went out for delivery and never came back. Let's get you back home!
        </Typography>

        <Button
          component={Link}
          to="/"
          variant="contained"
          color="primary"
          size="large"
          sx={{ fontWeight: 800, px: 5, borderRadius: 3, boxShadow: '0 4px 16px rgba(255,193,7,0.4)' }}
        >
          Back to Home
        </Button>
      </motion.div>
    </Box>
  )
}
