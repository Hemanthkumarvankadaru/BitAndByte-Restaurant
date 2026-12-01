import { Box, Container, Typography, Link as MuiLink } from '@mui/material'
import FastfoodIcon from '@mui/icons-material/Fastfood'
import DeliveryDiningIcon from '@mui/icons-material/DeliveryDining'
import SecurityIcon from '@mui/icons-material/Security'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <Box component="footer" sx={{ bgcolor: 'background.paper', borderTop: '1px solid', borderTopColor: 'divider', mt: 'auto', pt: 6, pb: 4 }}>
      <Container maxWidth="lg">
        {/* 1. Value propositions — 3 items with equal spacing: Left, Center, Right */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr 1fr' },
            alignItems: 'center',
            mb: 5,
            pb: 4,
            borderBottom: '1px solid', borderBottomColor: 'divider',
            gap: { xs: 2.5, md: 3 },
          }}
        >
          {/* Left item: Lightning Fast Delivery */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              justifyContent: { xs: 'flex-start', md: 'flex-start' },
            }}
          >
            <Box
              sx={{
                bgcolor: 'brand.soft',
                p: 1.5,
                borderRadius: 2.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <DeliveryDiningIcon sx={{ color: 'brand.accent', fontSize: 32 }} />
            </Box>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                Lightning Fast Delivery
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Free delivery above ₹500
              </Typography>
            </Box>
          </Box>

          {/* Center item: Fresh & Hygienic Food */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              justifyContent: { xs: 'flex-start', md: 'center' },
            }}
          >
            <Box
              sx={{
                bgcolor: 'brand.soft',
                p: 1.5,
                borderRadius: 2.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <FastfoodIcon sx={{ color: 'brand.accent', fontSize: 32 }} />
            </Box>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                Fresh & Hygienic Food
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Prepared with premium ingredients
              </Typography>
            </Box>
          </Box>

          {/* Right item: Secure Ordering */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              justifyContent: { xs: 'flex-start', md: 'flex-end' },
            }}
          >
            <Box
              sx={{
                bgcolor: 'brand.soft',
                p: 1.5,
                borderRadius: 2.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <SecurityIcon sx={{ color: 'brand.accent', fontSize: 32 }} />
            </Box>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                Secure Ordering
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Secure online payments with Razorpay
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* 2. Main Footer links — 4 equal parts with equal spaces between them */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(4, 1fr)',
            },
            gap: { xs: 4, sm: 3, md: 4 },
            mb: 5,
          }}
        >
          {/* Part 1 (Left): Company brand & description */}
          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <Box
                sx={{
                  width: 34,
                  height: 34,
                  borderRadius: '8px',
                  bgcolor: 'primary.main',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 6px rgba(255,193,7,0.35)',
                }}
              >
                <FastfoodIcon sx={{ color: 'brand.onYellow', fontSize: 20 }} />
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 900 }}>
                Bit<span style={{ color: '#FFA000' }}>&</span>Byte
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 260, lineHeight: 1.6 }}>
              Your neighborhood kitchen serving authentic, piping hot biryanis, starters, and gourmet meals at lightning speed.
            </Typography>
          </Box>

          {/* Part 2 (Middle-Left): Quick Links */}
          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: 800,
                mb: 2,
                color: 'text.primary',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                fontSize: '0.8rem',
              }}
            >
              Quick Links
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2 }}>
              <MuiLink
                component={Link}
                to="/"
                color="text.secondary"
                underline="hover"
                sx={{ fontWeight: 600, fontSize: '0.9rem', '&:hover': { color: 'brand.accent' } }}
              >
                Home
              </MuiLink>
              <MuiLink
                component={Link}
                to="/menu"
                color="text.secondary"
                underline="hover"
                sx={{ fontWeight: 600, fontSize: '0.9rem', '&:hover': { color: 'brand.accent' } }}
              >
                Browse Menu
              </MuiLink>
              <MuiLink
                component={Link}
                to="/cart"
                color="text.secondary"
                underline="hover"
                sx={{ fontWeight: 600, fontSize: '0.9rem', '&:hover': { color: 'brand.accent' } }}
              >
                Shopping Cart
              </MuiLink>
            </Box>
          </Box>

          {/* Part 3 (Middle-Right): Customer Care */}
          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: 800,
                mb: 2,
                color: 'text.primary',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                fontSize: '0.8rem',
              }}
            >
              Customer Care
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2 }}>
              <MuiLink
                component={Link}
                to="/orders"
                color="text.secondary"
                underline="hover"
                sx={{ fontWeight: 600, fontSize: '0.9rem', '&:hover': { color: 'brand.accent' } }}
              >
                Order History
              </MuiLink>
              <MuiLink
                component={Link}
                to="/profile"
                color="text.secondary"
                underline="hover"
                sx={{ fontWeight: 600, fontSize: '0.9rem', '&:hover': { color: 'brand.accent' } }}
              >
                Delivery Addresses
              </MuiLink>
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600, fontSize: '0.9rem' }}>
                Support: 9000000000
              </Typography>
            </Box>
          </Box>

          {/* Part 4 (Right): Store Hours */}
          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: 800,
                mb: 2,
                color: 'text.primary',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                fontSize: '0.8rem',
              }}
            >
              Store Hours
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary', mb: 1 }}>
              <AccessTimeIcon fontSize="small" sx={{ color: 'brand.accent' }} />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>11:00 AM – 11:30 PM Everyday</Typography>
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.5 }}>
              GST 5% applicable on all food orders. Fast kitchen dispatch within 20 mins.
            </Typography>
          </Box>
        </Box>

        {/* Bottom copyright line */}
        <Box
          sx={{
            pt: 3,
            borderTop: '1px solid', borderTopColor: 'divider',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          <Typography variant="caption" color="text.secondary">
            © 2026 BitAndByte Restaurant. Built with ❤️.
          </Typography>
          <Typography variant="caption" color="text.secondary">
            All Rights Reserved.
          </Typography>
        </Box>
      </Container>
    </Box>
  )
}
