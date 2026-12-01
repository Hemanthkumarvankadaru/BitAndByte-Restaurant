import { useState } from 'react'
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Badge,
  Box,
  Container,
  Menu,
  MenuItem,
  Avatar,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  Divider,
  Tooltip,
} from '@mui/material'
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined'
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu'
import MenuIcon from '@mui/icons-material/Menu'
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined'
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined'
import OutdoorGrillIcon from '@mui/icons-material/OutdoorGrill'
import FastfoodIcon from '@mui/icons-material/Fastfood'
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useColorMode } from '../hooks/useColorMode'

/**
 * Links each role can see. Guests and customers shop; the admin and kitchen staff have no cart
 * (the API refuses it), so they get their own areas instead.
 */
function navLinksFor({ isAdmin, isKitchen, isCustomer }) {
  const links = [{ to: '/menu', label: 'Menu', icon: <RestaurantMenuIcon />, match: (p) => p === '/menu' }]
  if (isCustomer) {
    links.push({ to: '/orders', label: 'My Orders', icon: <ReceiptLongOutlinedIcon />, match: (p) => p.startsWith('/orders') })
  }
  if (isAdmin) {
    links.push({ to: '/admin/dashboard', label: 'Admin Panel', icon: <DashboardOutlinedIcon />, match: (p) => p.startsWith('/admin') })
  }
  if (isAdmin || isKitchen) {
    links.push({ to: '/kitchen', label: 'Kitchen Display', icon: <OutdoorGrillIcon />, match: (p) => p.startsWith('/kitchen') })
  }
  return links
}

function Brand({ compact = false }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: compact ? 1 : 1.2 }}>
      <Box
        sx={{
          width: compact ? 32 : 38,
          height: compact ? 32 : 38,
          borderRadius: compact ? '8px' : '10px',
          bgcolor: 'primary.main',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <FastfoodIcon sx={{ color: 'brand.onYellow', fontSize: compact ? 18 : 22 }} />
      </Box>
      <Box>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 900,
            fontSize: compact ? '1.1rem' : { xs: '1.2rem', md: '1.35rem' },
            color: 'text.primary',
            letterSpacing: '-0.02em',
            lineHeight: 1,
          }}
        >
          Bit
          <Box component="span" sx={{ color: 'brand.accent' }}>
            &amp;
          </Box>
          Byte
        </Typography>
        {!compact && (
          <Typography
            variant="caption"
            sx={{
              fontSize: '0.65rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: 'text.secondary',
              textTransform: 'uppercase',
            }}
          >
            Fast & Fresh Food
          </Typography>
        )}
      </Box>
    </Box>
  )
}

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, isKitchen, isCustomer, logout } = useAuth()
  const { itemCount } = useCart()
  const { mode, toggleMode } = useColorMode()
  const navigate = useNavigate()
  const location = useLocation()

  const [anchorEl, setAnchorEl] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)

  const links = navLinksFor({ isAdmin, isKitchen, isCustomer })
  // Guests see the cart too: opening it sends them to login and back (gap G36).
  const showCart = !isAuthenticated || isCustomer
  const darkMode = mode === 'dark'
  const modeLabel = darkMode ? 'Switch to light mode' : 'Switch to dark mode'

  const closeUserMenu = () => setAnchorEl(null)

  const handleLogout = async () => {
    closeUserMenu()
    setMobileOpen(false)
    await logout()
    navigate('/')
  }

  const cartButton = (size) => (
    <IconButton
      component={Link}
      to="/cart"
      aria-label={`Cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
      sx={{
        bgcolor: 'brand.soft',
        color: 'text.primary',
        p: size === 'small' ? 1 : 1.2,
        border: '1px solid',
        borderColor: 'brand.border',
        '&:hover': { bgcolor: 'brand.soft' },
      }}
    >
      <Badge badgeContent={itemCount} color="error" overlap="circular">
        <ShoppingBagOutlinedIcon fontSize={size} />
      </Badge>
    </IconButton>
  )

  const modeButton = (
    <Tooltip title={modeLabel}>
      <IconButton onClick={toggleMode} aria-label={modeLabel} sx={{ color: 'text.primary' }}>
        {darkMode ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
      </IconButton>
    </Tooltip>
  )

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{ bgcolor: 'background.paper', borderBottom: '2px solid', borderBottomColor: 'primary.main' }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ minHeight: { xs: 64, md: 72 }, justifyContent: 'space-between' }}>
          <Box component={Link} to="/" aria-label="BitAndByte home" sx={{ textDecoration: 'none' }}>
            <Brand />
          </Box>

          {/* Desktop */}
          <Box component="nav" aria-label="Main" sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1 }}>
            {links.map((link) => {
              const active = link.match(location.pathname)
              return (
                <Button
                  key={link.to}
                  component={Link}
                  to={link.to}
                  startIcon={link.icon}
                  aria-current={active ? 'page' : undefined}
                  sx={{
                    color: active ? 'brand.accent' : 'text.primary',
                    fontWeight: active ? 800 : 600,
                    bgcolor: active ? 'brand.soft' : 'transparent',
                    borderRadius: 2,
                    px: 2,
                    '&:hover': { bgcolor: 'brand.soft' },
                  }}
                >
                  {link.label}
                </Button>
              )
            })}

            {modeButton}
            {showCart && cartButton('medium')}

            {isAuthenticated ? (
              <Box sx={{ ml: 1 }}>
                <Button
                  onClick={(event) => setAnchorEl(event.currentTarget)}
                  aria-haspopup="menu"
                  startIcon={
                    <Avatar
                      sx={{
                        width: 32,
                        height: 32,
                        bgcolor: 'primary.main',
                        color: 'brand.onYellow',
                        fontWeight: 700,
                        fontSize: '0.9rem',
                      }}
                    >
                      {(user?.fullName || user?.username || 'U').charAt(0).toUpperCase()}
                    </Avatar>
                  }
                  sx={{ color: 'text.primary', fontWeight: 700, textTransform: 'none', borderRadius: 2, px: 1.5 }}
                >
                  {user?.fullName?.split(' ')[0] || user?.username}
                </Button>
                <Menu
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={closeUserMenu}
                  transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                  anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                  slotProps={{ paper: { sx: { mt: 1, minWidth: 200, borderRadius: 2 } } }}
                >
                  <MenuItem component={Link} to="/profile" onClick={closeUserMenu} sx={{ fontWeight: 600, gap: 1.5 }}>
                    <AccountCircleOutlinedIcon fontSize="small" />
                    {isCustomer ? 'Profile & Addresses' : 'Account & Password'}
                  </MenuItem>
                  <Divider />
                  <MenuItem onClick={handleLogout} sx={{ fontWeight: 600, color: 'error.main', gap: 1.5 }}>
                    <LogoutOutlinedIcon fontSize="small" /> Sign Out
                  </MenuItem>
                </Menu>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', gap: 1, ml: 1 }}>
                <Button
                  component={Link}
                  to="/login"
                  state={{ from: location }}
                  variant="outlined"
                  sx={{
                    color: 'text.primary',
                    borderColor: 'divider',
                    fontWeight: 700,
                    '&:hover': { borderColor: 'primary.main', bgcolor: 'brand.softer' },
                  }}
                >
                  Log In
                </Button>
                <Button component={Link} to="/register" state={{ from: location }} variant="contained" sx={{ fontWeight: 700 }}>
                  Sign Up
                </Button>
              </Box>
            )}
          </Box>

          {/* Phone */}
          <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 0.5 }}>
            {modeButton}
            {showCart && cartButton('small')}
            <IconButton onClick={() => setMobileOpen(true)} aria-label="Open menu" sx={{ color: 'text.primary' }}>
              <MenuIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </Container>

      <Drawer anchor="right" open={mobileOpen} onClose={() => setMobileOpen(false)} slotProps={{ paper: { sx: { width: 280, p: 2 } } }}>
        <Box sx={{ mb: 3 }}>
          <Brand compact />
        </Box>

        <List component="nav" aria-label="Main">
          {[{ to: '/', label: 'Home', icon: <HomeOutlinedIcon />, match: (p) => p === '/' }, ...links].map((link) => (
            <ListItem key={link.to} disablePadding>
              <ListItemButton
                component={Link}
                to={link.to}
                selected={link.match(location.pathname)}
                onClick={() => setMobileOpen(false)}
                sx={{ borderRadius: 2 }}
              >
                <ListItemIcon>{link.icon}</ListItemIcon>
                <ListItemText primary={link.label} slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
              </ListItemButton>
            </ListItem>
          ))}

          {isAuthenticated && (
            <ListItem disablePadding>
              <ListItemButton component={Link} to="/profile" onClick={() => setMobileOpen(false)} sx={{ borderRadius: 2 }}>
                <ListItemIcon>
                  <AccountCircleOutlinedIcon />
                </ListItemIcon>
                <ListItemText
                  primary={isCustomer ? 'Profile & Addresses' : 'Account & Password'}
                  slotProps={{ primary: { sx: { fontWeight: 600 } } }}
                />
              </ListItemButton>
            </ListItem>
          )}
        </List>

        <Divider sx={{ my: 2 }} />

        {isAuthenticated ? (
          <Button fullWidth variant="outlined" color="error" startIcon={<LogoutOutlinedIcon />} onClick={handleLogout} sx={{ borderRadius: 2 }}>
            Sign Out
          </Button>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Button
              fullWidth
              variant="outlined"
              component={Link}
              to="/login"
              state={{ from: location }}
              onClick={() => setMobileOpen(false)}
              sx={{ fontWeight: 700 }}
            >
              Log In
            </Button>
            <Button
              fullWidth
              variant="contained"
              component={Link}
              to="/register"
              state={{ from: location }}
              onClick={() => setMobileOpen(false)}
              sx={{ fontWeight: 700 }}
            >
              Create Account
            </Button>
          </Box>
        )}
      </Drawer>
    </AppBar>
  )
}
