// Admin section layout: a sticky left sidebar on md+ screens, a sticky scrollable tab bar below md.
import { useEffect } from 'react'
import {
  Box,
  Chip,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Divider,
  Tabs,
  Tab,
} from '@mui/material'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu'
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined'
import SoupKitchenOutlinedIcon from '@mui/icons-material/SoupKitchenOutlined'
import LockResetIcon from '@mui/icons-material/LockReset'
import FastfoodIcon from '@mui/icons-material/Fastfood'
import { Link, useLocation, Outlet } from 'react-router-dom'
import { adminApi } from '../../api/admin'
import { useAdminQuery } from './adminUtils'

const SIDEBAR_W = 230
// Heights of the sticky Navbar (see components/Navbar: Toolbar minHeight).
const NAVBAR_H = { xs: 64, md: 72 }

const PASSWORD_REQUESTS = '/admin/password-requests'
const REQUESTS_REFRESH_MS = 60_000

const NAV = [
  { label: 'Dashboard', icon: <DashboardOutlinedIcon />, path: '/admin/dashboard' },
  { label: 'Orders', icon: <ReceiptLongOutlinedIcon />, path: '/admin/orders' },
  { label: 'Menu', icon: <RestaurantMenuIcon />, path: '/admin/menu' },
  { label: 'Categories', icon: <CategoryOutlinedIcon />, path: '/admin/categories' },
  { label: 'Password requests', icon: <LockResetIcon />, path: PASSWORD_REQUESTS },
  { label: 'Kitchen display', icon: <SoupKitchenOutlinedIcon />, path: '/kitchen', external: true },
]

export default function AdminLayout() {
  const { pathname } = useLocation()
  const current = NAV.find((n) => !n.external && pathname.startsWith(n.path))?.path ?? false

  // Loaded here so the menu can show how many staff members are waiting on every admin page.
  const passwordRequests = useAdminQuery(adminApi.getPasswordRequests)
  const waiting = passwordRequests.data?.length || 0
  const { reload } = passwordRequests
  useEffect(() => {
    const timer = setInterval(reload, REQUESTS_REFRESH_MS)
    return () => clearInterval(timer)
  }, [reload])

  return (
    <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, flex: 1, minHeight: 0 }}>
      {/* Mobile and tablet: scrollable tabs under the Navbar */}
      <Box
        component="nav"
        aria-label="Admin sections"
        sx={{
          display: { xs: 'block', md: 'none' },
          position: 'sticky',
          top: NAVBAR_H.xs,
          zIndex: (theme) => theme.zIndex.appBar - 1,
          bgcolor: 'background.paper',
          borderBottom: '1px solid',
          borderBottomColor: 'divider',
        }}
      >
        <Tabs
          value={current}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{
            minHeight: 48,
            '& .MuiTab-root': { minHeight: 48, fontWeight: 700, textTransform: 'none', color: 'text.secondary' },
            '& .MuiTab-root.Mui-selected': { color: 'text.primary' },
            '& .MuiTabs-indicator': { bgcolor: 'primary.main', height: 3 },
          }}
        >
          {NAV.map((item) => (
            <Tab
              key={item.path}
              value={item.external ? `ext:${item.path}` : item.path}
              label={item.path === PASSWORD_REQUESTS && waiting ? `${item.label} (${waiting})` : item.label}
              icon={item.icon}
              iconPosition="start"
              component={Link}
              to={item.path}
            />
          ))}
        </Tabs>
      </Box>

      {/* Desktop sidebar */}
      <Box
        component="aside"
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          width: SIDEBAR_W,
          flexShrink: 0,
          borderRight: '1px solid',
          borderRightColor: 'divider',
          bgcolor: 'brand.softer',
          position: 'sticky',
          top: NAVBAR_H.md,
          alignSelf: 'flex-start',
          height: `calc(100vh - ${NAVBAR_H.md}px)`,
          overflowY: 'auto',
        }}
      >
        <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.2 }}>
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: '8px',
              bgcolor: 'primary.main',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FastfoodIcon sx={{ color: 'brand.onYellow', fontSize: 18 }} />
          </Box>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 900, lineHeight: 1, color: 'text.primary' }}>
              Admin Panel
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', lineHeight: 1 }}>
              BitAndByte
            </Typography>
          </Box>
        </Box>

        <Divider sx={{ mb: 1 }} />

        <List dense sx={{ px: 1 }}>
          {NAV.map((item) => {
            const active = item.path === current
            return (
              <ListItem
                key={item.path}
                disablePadding
                sx={{ mb: 0.5, ...(item.external && { mt: 1, pt: 1, borderTop: '1px solid', borderTopColor: 'divider' }) }}
              >
                <ListItemButton
                  component={Link}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  sx={{
                    borderRadius: 2,
                    bgcolor: active ? 'brand.soft' : 'transparent',
                    color: active ? 'brand.accent' : 'text.primary',
                    '&:hover': { bgcolor: 'brand.soft' },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36, color: active ? 'brand.accent' : 'text.secondary' }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    slotProps={{ primary: { sx: { fontWeight: active ? 800 : 600, fontSize: '0.9rem' } } }}
                  />
                  {item.path === PASSWORD_REQUESTS && waiting > 0 && (
                    <Chip label={waiting} size="small" color="error" aria-label={`${waiting} waiting`} sx={{ height: 20, fontWeight: 800 }} />
                  )}
                </ListItemButton>
              </ListItem>
            )
          })}
        </List>
      </Box>

      <Box component="main" sx={{ flex: 1, minWidth: 0, overflowX: 'hidden' }}>
        <Outlet context={passwordRequests} />
      </Box>
    </Box>
  )
}
