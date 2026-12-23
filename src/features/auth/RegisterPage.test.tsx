import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/api'
import { getCurrentUser, loginUser, registerUser } from './auth.api'
import { AuthProvider } from './AuthProvider'
import { LoginPage } from './LoginPage'
import { RegisterPage } from './RegisterPage'

vi.mock('./auth.api', () => ({
  getCurrentUser: vi.fn(),
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}))

const mockedRegisterUser = vi.mocked(registerUser)
const mockedGetCurrentUser = vi.mocked(getCurrentUser)
const mockedLoginUser = vi.mocked(loginUser)

function renderRegister() {
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <AuthProvider>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('RegisterPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.clearAllMocks()
    mockedGetCurrentUser.mockRejectedValue(new ApiError('Unauthorized', 401))
    mockedLoginUser.mockResolvedValue({
      accessToken: 'jwt',
      user: { id: 1, email: 'reader@example.com' },
    })
  })

  it('validates email, password length, and confirmation match', async () => {
    const user = userEvent.setup()
    renderRegister()

    await user.type(screen.getByLabelText(/^email$/i), 'not-an-email')
    await user.type(screen.getByLabelText(/^password$/i), 'short')
    await user.type(screen.getByLabelText(/confirm password/i), 'different')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument()
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument()
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument()
    expect(mockedRegisterUser).not.toHaveBeenCalled()
  })

  it('shows a clear conflict error when email is already registered', async () => {
    const user = userEvent.setup()
    mockedRegisterUser.mockRejectedValueOnce(
      new ApiError('An account with that email already exists.', 409),
    )

    renderRegister()

    await user.type(screen.getByLabelText(/^email$/i), 'taken@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'password123')
    await user.type(screen.getByLabelText(/confirm password/i), 'password123')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/i)
  })

  it('creates an account and redirects to sign in with the email prefilled', async () => {
    const user = userEvent.setup()
    mockedRegisterUser.mockResolvedValueOnce({ id: 4, email: 'reader@example.com' })

    renderRegister()

    await user.type(screen.getByLabelText(/^email$/i), 'reader@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'password123')
    await user.type(screen.getByLabelText(/confirm password/i), 'password123')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument()
    })

    expect(mockedRegisterUser).toHaveBeenCalledWith({
      email: 'reader@example.com',
      password: 'password123',
    })
    expect(screen.getByLabelText(/^email$/i)).toHaveValue('reader@example.com')
    expect(screen.getByRole('status')).toHaveTextContent(/account created/i)
  })
})
