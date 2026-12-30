import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { CircularProgress, Box } from '@mui/material'
import MainLayout from '../components/MainLayout'
import RequireAuth from './RequireAuth'
import RequireRole from './RequireRole'
import NotFoundPage from '../components/NotFoundPage'
import ScrollToTop from '../components/ScrollToTop'

// Eagerly load lightweight pages
import HomePage from '../features/home/HomePage'
import LoginPage from '../features/auth/LoginPage'
import RegisterPage from '../features/auth/RegisterPage'
import ForgotPasswordPage from '../features/auth/ForgotPasswordPage'
import ResetPasswordPage from '../features/auth/ResetPasswordPage'
import VerifyEmailPage from '../features/auth/VerifyEmailPage'

// Lazily load heavier pages to reduce initial bundle size
const MenuPage = lazy(() => import('../features/menu/MenuPage'))
const CartPage = lazy(() => import('../features/cart/CartPage'))
const CheckoutPage = lazy(() => import('../features/checkout/CheckoutPage'))
// Dev-only page that simulates a payment when the backend has no Razorpay keys. It is left out
// of production builds; the backend endpoint only exists in the dev profile as well.
const PaymentSimulationPage = import.meta.env.DEV
  ? lazy(() => import('../features/checkout/PaymentSimulationPage'))
  : null
const OrdersPage = lazy(() => import('../features/orders/OrdersPage'))
const OrderDetailPage = lazy(() => import('../features/orders/OrderDetailPage'))
const ProfilePage = lazy(() => import('../features/profile/ProfilePage'))

// Admin section — all lazy
const AdminLayout = lazy(() => import('../features/admin/AdminLayout'))
const AdminDashboard = lazy(() => import('../features/admin/AdminDashboard'))
const AdminMenuPage = lazy(() => import('../features/admin/AdminMenuPage'))
const AdminOrdersPage = lazy(() => import('../features/admin/AdminOrdersPage'))
const AdminCategoriesPage = lazy(() => import('../features/admin/AdminCategoriesPage'))
const AdminPasswordRequestsPage = lazy(() => import('../features/admin/AdminPasswordRequestsPage'))

// Kitchen Display System (KDS)
const KitchenDashboard = lazy(() => import('../features/kitchen/KitchenDashboard'))

// Lightweight spinner shown while lazy chunks load
function PageLoader() {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <CircularProgress sx={{ color: 'primary.main' }} />
    </Box>
  )
}

export default function AppRoutes() {
  const location = useLocation()
  // Page transitions per path, but the admin area keeps one layout across its sub-pages.
  const routesKey = location.pathname.startsWith('/admin') ? '/admin' : location.pathname

  return (
    <>
      {/* Scroll the window to the top on every navigation */}
      <ScrollToTop />

      <AnimatePresence mode="wait">
        <Suspense fallback={<PageLoader />}>
          <Routes location={location} key={routesKey}>
            <Route path="/" element={<MainLayout />}>
              {/* Public */}
              <Route index element={<HomePage />} />
              <Route path="menu" element={<MenuPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
              {/* Opened from links in emails, with the token after '#' */}
              <Route path="reset-password" element={<ResetPasswordPage />} />
              <Route path="verify-email" element={<VerifyEmailPage />} />

              {/* Customer-only */}
              <Route
                path="cart"
                element={
                  <RequireRole role="CUSTOMER">
                    <CartPage />
                  </RequireRole>
                }
              />
              <Route
                path="checkout"
                element={
                  <RequireRole role="CUSTOMER">
                    <CheckoutPage />
                  </RequireRole>
                }
              />
              {PaymentSimulationPage && (
                <Route
                  path="payment-test/:id"
                  element={
                    <RequireRole role="CUSTOMER">
                      <PaymentSimulationPage />
                    </RequireRole>
                  }
                />
              )}
              <Route
                path="orders"
                element={
                  <RequireRole role="CUSTOMER">
                    <OrdersPage />
                  </RequireRole>
                }
              />
              <Route
                path="orders/:id"
                element={
                  <RequireRole role="CUSTOMER">
                    <OrderDetailPage />
                  </RequireRole>
                }
              />

              {/* Any logged-in user */}
              <Route
                path="profile"
                element={
                  <RequireAuth>
                    <ProfilePage />
                  </RequireAuth>
                }
              />

              {/* Kitchen KDS section */}
              <Route
                path="kitchen"
                element={
                  <RequireRole role={['KITCHEN', 'ADMIN']}>
                    <KitchenDashboard />
                  </RequireRole>
                }
              />

              {/* Admin section with its own sidebar layout
                  /admin redirects to /admin/dashboard */}
              <Route path="admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route
                path="admin/*"
                element={
                  <RequireRole role="ADMIN">
                    <AdminLayout />
                  </RequireRole>
                }
              >
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="menu" element={<AdminMenuPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="password-requests" element={<AdminPasswordRequestsPage />} />
              </Route>

              {/* 404 */}
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
      </AnimatePresence>
    </>
  )
}
