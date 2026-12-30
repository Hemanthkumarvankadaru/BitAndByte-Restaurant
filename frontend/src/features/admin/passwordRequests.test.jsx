import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../../api/admin'
import { AuthContext } from '../../context/contexts'
import AdminEmailForm from '../profile/AdminEmailForm'
import AdminLayout from './AdminLayout'
import AdminPasswordRequestsPage from './AdminPasswordRequestsPage'

vi.mock('../../api/admin', () => ({
  adminApi: {
    getPasswordRequests: vi.fn(),
    approvePasswordRequest: vi.fn(),
    rejectPasswordRequest: vi.fn(),
    changeOwnEmail: vi.fn(),
  },
}))

const REQUEST = { id: 7, username: 'kitchen', fullName: 'Kitchen Staff', email: 'cook@example.com', requestedAt: '2026-12-30T06:00:00Z' }

function openPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/password-requests']}>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="password-requests" element={<AdminPasswordRequestsPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => vi.resetAllMocks())

describe('password requests', () => {
  it('shows the waiting count and sends the link when approved', async () => {
    adminApi.getPasswordRequests.mockResolvedValueOnce([REQUEST]).mockResolvedValue([])
    openPage()
    expect(await screen.findByText('Kitchen Staff')).toBeInTheDocument()
    expect(screen.getByLabelText('1 waiting')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Approve and send link' }))
    expect(await screen.findByText('No open requests')).toBeInTheDocument()
    expect(adminApi.approvePasswordRequest).toHaveBeenCalledWith(7, 'cook@example.com')
  })

  it('needs a real address before it can be approved', async () => {
    adminApi.getPasswordRequests.mockResolvedValue([{ ...REQUEST, email: 'kitchen@bitandbyte-restaurant.local' }])
    openPage()
    expect(await screen.findByText(/placeholder address/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Approve and send link' })).toBeDisabled()
    fireEvent.change(screen.getByLabelText(/Send the link to/), { target: { value: 'cook@example.com' } })
    expect(screen.getByRole('button', { name: 'Approve and send link' })).toBeEnabled()
  })

  it('can be rejected', async () => {
    adminApi.getPasswordRequests.mockResolvedValue([REQUEST])
    openPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Reject' }))
    await waitFor(() => expect(adminApi.rejectPasswordRequest).toHaveBeenCalledWith(7))
    expect(adminApi.approvePasswordRequest).not.toHaveBeenCalled()
  })
})

describe('admin recovery email', () => {
  it('warns about the placeholder address and shows a wrong password on its field', async () => {
    adminApi.changeOwnEmail.mockRejectedValue({ response: { data: { error: 'WRONG_PASSWORD', message: 'Current password is incorrect' } } })
    render(
      <AuthContext.Provider value={{ user: { email: 'admin@bitandbyte-restaurant.local' }, refreshUser: vi.fn() }}>
        <AdminEmailForm />
      </AuthContext.Provider>,
    )
    expect(screen.getByText(/placeholder address/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'owner@example.com' } })
    fireEvent.change(screen.getByLabelText(/Current password/), { target: { value: 'nope' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save email' }))
    expect(await screen.findByText('Current password is incorrect')).toBeInTheDocument()
    expect(adminApi.changeOwnEmail).toHaveBeenCalledWith({ email: 'owner@example.com', currentPassword: 'nope' })
  })
})
