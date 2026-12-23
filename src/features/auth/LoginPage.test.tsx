import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/api'
import { getCurrentUser, loginUser, registerUser } from './auth.api'
import { TOKEN_STORAGE_KEY } from './AuthContext'
import { AuthProvider } from './AuthProvider'
import { LoginPage } from './LoginPage'

vi.mock('./auth.api', () => ({
  getCurrentUser: vi.fn(),
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}))

const mockedLoginUser = vi.mocked(loginUser)
const mockedGetCurrentUser = vi.mocked(getCurrentUser)
const mockedRegisterUser = vi.mocked(registerUser)

function renderLogin(initialEntry: string | { pathname: string; state?: unknown } = '/login') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<div>Register screen</div>} />
          <Route path="/" element={<div>Catalog screen</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.clearAllMocks()
    mockedGetCurrentUser.mockRejectedValue(new ApiError('Unauthorized', 401))
    mockedRegisterUser.mockResolvedValue({ id: 1, email: 'reader@example.com' })
  })

  it('shows inline validation errors when fields are empty or invalid', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument()
    expect(screen.getByText(/enter your password/i)).toBeInTheDocument()
    expect(mockedLoginUser).not.toHaveBeenCalled()
  })

  it('signs in, stores the JWT token, and navigates to the catalog', async () => {
    const user = userEvent.setup()
    mockedLoginUser.mockResolvedValueOnce({
      accessToken: 'jwt-login-token',
      user: { id: 1, email: 'reader@example.com' },
    })

    renderLogin()

    await user.type(screen.getByLabelText(/email/i), 'reader@example.com')
    await user.type(screen.getByLabelText(/password/i), 'secret123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(screen.getByText('Catalog screen')).toBeInTheDocument()
    })

    expect(mockedLoginUser).toHaveBeenCalledWith({
      email: 'reader@example.com',
      password: 'secret123',
    })
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBe('jwt-login-token')
  })

  it('displays server error messages for invalid credentials', async () => {
    const user = userEvent.setup()
    mockedLoginUser.mockRejectedValueOnce(new ApiError('Invalid email or password.', 401))

    renderLogin()

    await user.type(screen.getByLabelText(/email/i), 'reader@example.com')
    await user.type(screen.getByLabelText(/password/i), 'wrongpass')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i)
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  it('prefills email and shows confirmation notice after registration', () => {
    renderLogin({
      pathname: '/login',
      state: { registeredEmail: 'newreader@example.com' },
    })

    expect(screen.getByRole('status')).toHaveTextContent(/account created/i)
    expect(screen.getByLabelText(/email/i)).toHaveValue('newreader@example.com')
  })
})
