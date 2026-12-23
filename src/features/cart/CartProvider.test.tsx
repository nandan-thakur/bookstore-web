import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TOKEN_STORAGE_KEY } from '@/features/auth/AuthContext'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { getCurrentUser, loginUser, registerUser } from '@/features/auth/auth.api'
import { useAuth } from '@/features/auth/useAuth'
import { ApiError } from '@/lib/api'
import { addCartItem, getCart, removeCartItem, updateCartItem } from './cart.api'
import type { Cart } from './cart.types'
import { CartProvider } from './CartProvider'
import { useCart } from './useCart'

vi.mock('@/features/auth/auth.api', () => ({
  getCurrentUser: vi.fn(),
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}))

vi.mock('./cart.api', () => ({
  getCart: vi.fn(),
  addCartItem: vi.fn(),
  updateCartItem: vi.fn(),
  removeCartItem: vi.fn(),
}))

const mockedGetCurrentUser = vi.mocked(getCurrentUser)
const mockedLoginUser = vi.mocked(loginUser)
const mockedRegisterUser = vi.mocked(registerUser)
const mockedGetCart = vi.mocked(getCart)
const mockedAddCartItem = vi.mocked(addCartItem)
const mockedUpdateCartItem = vi.mocked(updateCartItem)
const mockedRemoveCartItem = vi.mocked(removeCartItem)

const initialCart: Cart = {
  items: [
    {
      bookId: 1,
      title: 'Clean Code',
      author: 'Robert C. Martin',
      unitPrice: 29.99,
      quantity: 1,
      subtotal: 29.99,
    },
  ],
  total: 29.99,
}

const updatedCart: Cart = {
  items: [
    {
      bookId: 1,
      title: 'Clean Code',
      author: 'Robert C. Martin',
      unitPrice: 29.99,
      quantity: 3,
      subtotal: 89.97,
    },
  ],
  total: 89.97,
}

const emptyCart: Cart = { items: [], total: 0 }

function CartProbe() {
  const { logout } = useAuth()
  const { cart, itemCount, isLoading, addItem, updateItem, removeItem, clearCart } = useCart()

  return (
    <div>
      <span data-testid="count">{itemCount}</span>
      <span data-testid="total">{cart?.total ?? 'none'}</span>
      <span data-testid="loading">{String(isLoading)}</span>
      <button type="button" onClick={() => void addItem(1, 2)}>
        Add
      </button>
      <button type="button" onClick={() => void updateItem(1, 3)}>
        Update
      </button>
      <button type="button" onClick={() => void removeItem(1)}>
        Remove
      </button>
      <button type="button" onClick={clearCart}>
        Clear
      </button>
      <button type="button" onClick={logout}>
        Logout
      </button>
    </div>
  )
}

function renderWithProviders() {
  return render(
    <AuthProvider>
      <CartProvider>
        <CartProbe />
      </CartProvider>
    </AuthProvider>,
  )
}

describe('CartProvider', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.clearAllMocks()
    mockedLoginUser.mockResolvedValue({
      accessToken: 'jwt',
      user: { id: 1, email: 'reader@example.com' },
    })
    mockedRegisterUser.mockResolvedValue({ id: 1, email: 'reader@example.com' })
  })

  it('fetches the cart on sign-in and clears it on logout', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValueOnce(initialCart)

    renderWithProviders()

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('1')
    })
    expect(mockedGetCart).toHaveBeenCalledWith('jwt-123', expect.any(AbortSignal))
    expect(screen.getByTestId('total')).toHaveTextContent('29.99')

    await user.click(screen.getByRole('button', { name: /logout/i }))

    expect(screen.getByTestId('count')).toHaveTextContent('0')
    expect(screen.getByTestId('total')).toHaveTextContent('none')
  })

  it('replaces cart state from add and update responses', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValueOnce(emptyCart)
    mockedAddCartItem.mockResolvedValueOnce(initialCart)
    mockedUpdateCartItem.mockResolvedValueOnce(updatedCart)

    renderWithProviders()

    await waitFor(() => {
      expect(mockedGetCart).toHaveBeenCalledTimes(1)
    })

    await user.click(screen.getByRole('button', { name: /^add$/i }))
    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('1')
    })
    expect(mockedAddCartItem).toHaveBeenCalledWith('jwt-123', 1, 2)

    await user.click(screen.getByRole('button', { name: /^update$/i }))
    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('3')
    })
    expect(screen.getByTestId('total')).toHaveTextContent('89.97')
    expect(mockedUpdateCartItem).toHaveBeenCalledWith('jwt-123', 1, 3)
  })

  it('retrieves the cart again after a 204 removal', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValueOnce(initialCart).mockResolvedValueOnce(emptyCart)
    mockedRemoveCartItem.mockResolvedValueOnce(undefined)

    renderWithProviders()

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('1')
    })

    await user.click(screen.getByRole('button', { name: /^remove$/i }))

    await waitFor(() => {
      expect(mockedGetCart).toHaveBeenCalledTimes(2)
    })
    expect(mockedRemoveCartItem).toHaveBeenCalledWith('jwt-123', 1)
    expect(screen.getByTestId('count')).toHaveTextContent('0')
    expect(screen.getByTestId('total')).toHaveTextContent('0')
  })

  it('clears to an empty cart while signed in instead of staying in loading state', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValueOnce(initialCart)

    renderWithProviders()

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('1')
    })

    await user.click(screen.getByRole('button', { name: /^clear$/i }))

    expect(screen.getByTestId('count')).toHaveTextContent('0')
    expect(screen.getByTestId('total')).toHaveTextContent('0')
    expect(screen.getByTestId('loading')).toHaveTextContent('false')
  })

  it('does not fetch cart when anonymous', async () => {
    mockedGetCurrentUser.mockRejectedValue(new ApiError('Unauthorized', 401))

    renderWithProviders()

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('0')
    })
    expect(mockedGetCart).not.toHaveBeenCalled()
  })
})
