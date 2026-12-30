import { Box } from '@mui/material'
import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import VerifyEmailBanner from './VerifyEmailBanner'

// MainLayout wraps every page — sticky Navbar on top, flex-grow main area, Footer at bottom.
// The global <Toaster> lives in App.jsx so it works even outside this layout.
export default function MainLayout() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: 'brand.subtle' }}>
      <Navbar />
      <VerifyEmailBanner />
      <Box component="main" sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        <Outlet />
      </Box>
      <Footer />
    </Box>
  )
}
