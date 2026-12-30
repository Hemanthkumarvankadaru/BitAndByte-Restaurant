import { StrictMode } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authApi } from '../../api/auth'
import VerifyEmailBanner from '../../components/VerifyEmailBanner'
import { AuthContext } from '../../context/contexts'
import ForgotPasswordPage from './ForgotPasswordPage'
import ResetPasswordPage from './ResetPasswordPage'
import VerifyEmailPage from './VerifyEmailPage'

vi.mock('../../api/auth', () => ({
  authApi: {
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    verifyEmail: vi.fn(),
    resendVerification: vi.fn(),
    getCurrentUser: vi.fn(),
  },
}))

const apiError = (error, message) => ({ response: { data: { error, message } } })
let auth

function open(path) {
  return render(
    <StrictMode>
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={[path]}>
          <VerifyEmailBanner />
          <Routes>
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/login" element={<p>Login page</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </StrictMode>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  auth = { user: null, isAuthenticated: false, loading: false, logout: vi.fn(), refreshUser: vi.fn() }
})

describe('forgot password', () => {
  it('checks the address, then confirms without saying whether the account exists', async () => {
    open('/forgot-password')
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }))
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument()
    expect(authApi.forgotPassword).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: ' priya@example.com ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }))
    expect(await screen.findByText('Check your email')).toBeInTheDocument()
    expect(screen.getByText(/If an account uses/)).toBeInTheDocument()
    expect(authApi.forgotPassword).toHaveBeenCalledWith('priya@example.com')
  })
})

describe('reset password', () => {
  it('sends the token from the link, clears the session and goes to login', async () => {
    open('/reset-password#token=abc-123')
    fireEvent.change(screen.getByLabelText(/New password/), { target: { value: 'NewBiryani456' } })
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByText('Login page')).toBeInTheDocument()
    expect(authApi.resetPassword).toHaveBeenCalledWith('abc-123', 'NewBiryani456')
    expect(auth.logout).toHaveBeenCalled()
  })

  it('offers a new link when the old one is dead or incomplete', async () => {
    authApi.resetPassword.mockRejectedValue(apiError('INVALID_RESET_TOKEN', 'Link expired'))
    const { unmount } = open('/reset-password#token=old')
    fireEvent.change(screen.getByLabelText(/New password/), { target: { value: 'NewBiryani456' } })
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByText('Link expired')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Get a new link' })).toHaveAttribute('href', '/forgot-password')
    unmount()

    open('/reset-password')
    expect(screen.getByText(/link is incomplete/)).toBeInTheDocument()
  })
})

describe('email verification', () => {
  it('verifies once on load and refreshes the logged-in customer', async () => {
    auth = { ...auth, isAuthenticated: true }
    open('/verify-email#token=abc-123')
    expect(await screen.findByText('Email verified')).toBeInTheDocument()
    expect(authApi.verifyEmail).toHaveBeenCalledTimes(1)
    expect(authApi.verifyEmail).toHaveBeenCalledWith('abc-123')
    expect(auth.refreshUser).toHaveBeenCalled()
  })

  it('shows why a link failed', async () => {
    authApi.verifyEmail.mockRejectedValue(apiError('INVALID_VERIFICATION_LINK', 'Link expired'))
    open('/verify-email#token=old')
    expect(await screen.findByText('Link expired')).toBeInTheDocument()
  })

  it('shows the banner only when the backend asks for it, and disappears after verifying elsewhere', async () => {
    auth = { ...auth, user: { email: 'priya@example.com', mustVerifyEmail: false } }
    const { unmount } = open('/login')
    expect(screen.queryByRole('button', { name: 'Resend email' })).not.toBeInTheDocument()
    unmount()

    auth = { ...auth, user: { email: 'priya@example.com', mustVerifyEmail: true } }
    authApi.resendVerification.mockResolvedValue('Sent')
    authApi.getCurrentUser.mockResolvedValue({ mustVerifyEmail: false })
    open('/login')
    fireEvent.click(screen.getByRole('button', { name: 'Resend email' }))
    await waitFor(() => expect(authApi.resendVerification).toHaveBeenCalled())
    fireEvent.focus(window)
    await waitFor(() => expect(auth.refreshUser).toHaveBeenCalled())
  })
})
