import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TOKEN_STORAGE_KEY } from '@/features/auth/AuthContext'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { getCurrentUser, loginUser, registerUser } from '@/features/auth/auth.api'
import { ApiError } from '@/lib/api'
import { addCartItem, getCart, removeCartItem, updateCartItem } from './cart.api'
import type { Cart } from './cart.types'
import { CartPage } from './CartPage'
import { CartProvider } from './CartProvider'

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

const populatedCart: Cart = {
  items: [
    {
      bookId: 1,
      title: 'Clean Code',
      author: 'Robert C. Martin',
      unitPrice: 29.99,
      quantity: 2,
      subtotal: 59.98,
    },
    {
      bookId: 2,
      title: 'Effective Java',
      author: 'Joshua Bloch',
      unitPrice: 34.99,
      quantity: 1,
      subtotal: 34.99,
    },
  ],
  total: 94.97,
}

function renderCartPage() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <CartProvider>
          <CartPage />
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('CartPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.clearAllMocks()
    mockedLoginUser.mockResolvedValue({
      accessToken: 'jwt',
      user: { id: 1, email: 'reader@example.com' },
    })
    mockedRegisterUser.mockResolvedValue({ id: 1, email: 'reader@example.com' })
    mockedAddCartItem.mockResolvedValue(populatedCart)
  })

  it('prompts anonymous visitors to sign in', async () => {
    renderCartPage()

    expect(await screen.findByText(/sign in to view your cart/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login')
  })

  it('renders an empty-cart state with a link to browse books', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValueOnce({ items: [], total: 0 })

    renderCartPage()

    expect(await screen.findByText(/your cart is empty/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /browse books/i })).toHaveAttribute('href', '/')
  })

  it('displays items, quantities, subtotals, and the server total', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValueOnce(populatedCart)

    renderCartPage()

    expect(await screen.findByText('Clean Code')).toBeInTheDocument()
    expect(screen.getByText('Robert C. Martin')).toBeInTheDocument()
    expect(screen.getByText('₹59.98')).toBeInTheDocument()

    expect(screen.getByText('Effective Java')).toBeInTheDocument()
    expect(screen.getByText('₹94.97')).toBeInTheDocument()
    expect(screen.getByText(/3 items/i)).toBeInTheDocument()
  })

  it('updates item quantity using PUT and reflects returned totals', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValueOnce(populatedCart)
    mockedUpdateCartItem.mockResolvedValueOnce({
      items: [
        { ...populatedCart.items[0], quantity: 3, subtotal: 89.97 },
        populatedCart.items[1],
      ],
      total: 124.96,
    })

    renderCartPage()

    await screen.findByText('Clean Code')
    await user.click(screen.getByRole('button', { name: /increase quantity of clean code/i }))

    expect(await screen.findByText('₹89.97')).toBeInTheDocument()
    expect(screen.getByText('₹124.96')).toBeInTheDocument()
    expect(mockedUpdateCartItem).toHaveBeenCalledWith('jwt-123', 1, 3)
  })

  it('removes an item via DELETE and re-fetches the updated cart', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart
      .mockResolvedValueOnce(populatedCart)
      .mockResolvedValueOnce({ items: [populatedCart.items[1]], total: 34.99 })
    mockedRemoveCartItem.mockResolvedValueOnce(undefined)

    renderCartPage()

    await screen.findByText('Clean Code')
    await user.click(screen.getByRole('button', { name: /remove clean code from cart/i }))

    await waitFor(() => {
      expect(screen.queryByText('Clean Code')).not.toBeInTheDocument()
    })
    expect(mockedRemoveCartItem).toHaveBeenCalledWith('jwt-123', 1)
    expect(mockedGetCart).toHaveBeenCalledTimes(2)
    expect(screen.getByText('Effective Java')).toBeInTheDocument()
    expect(screen.getAllByText('₹34.99').length).toBeGreaterThanOrEqual(2)
  })

  it('shows an error alert and retains cart items when an update fails', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValueOnce(populatedCart)
    mockedUpdateCartItem.mockRejectedValueOnce(new ApiError('Quantity update failed.', 400))

    renderCartPage()

    await screen.findByText('Clean Code')
    await user.click(screen.getByRole('button', { name: /decrease quantity of clean code/i }))

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText(/quantity update failed/i)).toBeInTheDocument()
    expect(screen.getByText('Clean Code')).toBeInTheDocument()
    expect(screen.getByText('₹94.97')).toBeInTheDocument()
  })

  it('disables increment and shows a max hint when quantity reaches 10', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValueOnce({
      items: [
        {
          bookId: 1,
          title: 'Clean Code',
          author: 'Robert C. Martin',
          unitPrice: 29.99,
          quantity: 10,
          subtotal: 299.9,
        },
      ],
      total: 299.9,
    })

    renderCartPage()

    expect(await screen.findByText('Max 10')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /increase quantity of clean code/i })).toBeDisabled()
  })
})
