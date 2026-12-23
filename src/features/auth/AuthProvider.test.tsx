import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiRequest } from '@/lib/api'
import { getCurrentUser, loginUser, registerUser } from './auth.api'
import { TOKEN_STORAGE_KEY } from './AuthContext'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './useAuth'

vi.mock('./auth.api', () => ({
  getCurrentUser: vi.fn(),
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}))

const mockedGetCurrentUser = vi.mocked(getCurrentUser)
const mockedLoginUser = vi.mocked(loginUser)
const mockedRegisterUser = vi.mocked(registerUser)

function AuthProbe() {
  const { user, accessToken, isAuthenticated, isRestoring, login, logout } = useAuth()

  return (
    <div>
      <span data-testid="restoring">{String(isRestoring)}</span>
      <span data-testid="authenticated">{String(isAuthenticated)}</span>
      <span data-testid="email">{user?.email ?? 'none'}</span>
      <span data-testid="token">{accessToken ?? 'none'}</span>
      <button
        type="button"
        onClick={() => {
          void login({ email: 'reader@example.com', password: 'password123' })
        }}
      >
        Trigger login
      </button>
      <button type="button" onClick={logout}>
        Trigger logout
      </button>
    </div>
  )
}

describe('AuthProvider', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('restores the signed-in user from sessionStorage using GET /api/users/me', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'stored-jwt')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 7, email: 'reader@example.com' })

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('restoring')).toHaveTextContent('false')
    })

    expect(mockedGetCurrentUser).toHaveBeenCalledWith('stored-jwt', expect.any(AbortSignal))
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true')
    expect(screen.getByTestId('email')).toHaveTextContent('reader@example.com')
    expect(screen.getByTestId('token')).toHaveTextContent('stored-jwt')
  })

  it('clears the stored token when session restore returns 401', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'expired-jwt')
    mockedGetCurrentUser.mockRejectedValueOnce(new ApiError('Unauthorized', 401))

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('restoring')).toHaveTextContent('false')
    })

    expect(screen.getByTestId('authenticated')).toHaveTextContent('false')
    expect(screen.getByTestId('token')).toHaveTextContent('none')
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  it('stores the token on login and clears it on logout', async () => {
    const user = userEvent.setup()
    mockedLoginUser.mockResolvedValueOnce({
      accessToken: 'fresh-jwt',
      user: { id: 1, email: 'reader@example.com' },
    })

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: /trigger login/i }))

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true')
    })
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBe('fresh-jwt')
    expect(screen.getByTestId('email')).toHaveTextContent('reader@example.com')

    await user.click(screen.getByRole('button', { name: /trigger logout/i }))

    expect(screen.getByTestId('authenticated')).toHaveTextContent('false')
    expect(screen.getByTestId('token')).toHaveTextContent('none')
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  it('clears auth state when a protected API request receives 401', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'active-jwt')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedRegisterUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true')
    })

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ status: 401, detail: 'Token expired.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/problem+json' },
      }),
    )

    await act(async () => {
      await expect(apiRequest('/api/cart', { token: 'active-jwt' })).rejects.toMatchObject({
        status: 401,
      })
    })

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('false')
    })
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })
})
