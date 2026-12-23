import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TOKEN_STORAGE_KEY } from '@/features/auth/AuthContext'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { getCurrentUser, loginUser, registerUser } from '@/features/auth/auth.api'
import {
  addCartItem,
  getCart,
  removeCartItem,
  updateCartItem,
} from '@/features/cart/cart.api'
import type { Cart } from '@/features/cart/cart.types'
import { CartProvider } from '@/features/cart/CartProvider'
import { useCart } from '@/features/cart/useCart'
import { ApiError } from '@/lib/api'
import { getOrder, placeOrder } from './order.api'
import type { Order } from './order.types'
import { CheckoutPage } from './CheckoutPage'
import { OrderConfirmation } from './OrderConfirmation'

vi.mock('@/features/auth/auth.api', () => ({
  getCurrentUser: vi.fn(),
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}))

vi.mock('@/features/cart/cart.api', () => ({
  getCart: vi.fn(),
  addCartItem: vi.fn(),
  updateCartItem: vi.fn(),
  removeCartItem: vi.fn(),
}))

vi.mock('./order.api', () => ({
  placeOrder: vi.fn(),
  getOrder: vi.fn(),
}))

const mockedGetCurrentUser = vi.mocked(getCurrentUser)
const mockedLoginUser = vi.mocked(loginUser)
const mockedRegisterUser = vi.mocked(registerUser)
const mockedGetCart = vi.mocked(getCart)
const mockedAddCartItem = vi.mocked(addCartItem)
const mockedUpdateCartItem = vi.mocked(updateCartItem)
const mockedRemoveCartItem = vi.mocked(removeCartItem)
const mockedPlaceOrder = vi.mocked(placeOrder)
const mockedGetOrder = vi.mocked(getOrder)

const sampleCart: Cart = {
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

const sampleOrder: Order = {
  id: 42,
  createdAt: '2026-12-23T04:20:00Z',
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

function CartCountProbe() {
  const { itemCount } = useCart()
  return <span data-testid="cart-count">{itemCount}</span>
}

function renderCheckoutApp(initialEntry = '/checkout') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <CartProvider>
          <CartCountProbe />
          <Routes>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/orders/:orderId" element={<OrderConfirmation />} />
            <Route path="/cart" element={<div>Cart screen</div>} />
            <Route path="/" element={<div>Catalog screen</div>} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('CheckoutPage and OrderConfirmation', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.clearAllMocks()
    mockedLoginUser.mockResolvedValue({
      accessToken: 'jwt-123',
      user: { id: 1, email: 'reader@example.com' },
    })
    mockedRegisterUser.mockResolvedValue({ id: 1, email: 'reader@example.com' })
    mockedAddCartItem.mockResolvedValue(sampleCart)
    mockedUpdateCartItem.mockResolvedValue(sampleCart)
    mockedRemoveCartItem.mockResolvedValue(undefined)
  })

  it('prompts anonymous visitors to sign in', async () => {
    renderCheckoutApp()

    expect(await screen.findByText(/sign in to complete checkout/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login')
  })

  it('shows an empty state when the cart has no items', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValueOnce({ items: [], total: 0 })

    renderCheckoutApp()

    expect(await screen.findByText(/your cart is empty/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /browse books/i })).toHaveAttribute('href', '/')
  })

  it('places an order, clears shared cart state, and shows the saved confirmation', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValueOnce(sampleCart)
    mockedPlaceOrder.mockResolvedValueOnce(sampleOrder)
    mockedGetOrder.mockResolvedValueOnce(sampleOrder)

    renderCheckoutApp()

    expect(await screen.findByText('Clean Code')).toBeInTheDocument()
    expect(screen.getByText('Effective Java')).toBeInTheDocument()
    expect(screen.getByText('₹94.97')).toBeInTheDocument()
    expect(screen.getByTestId('cart-count')).toHaveTextContent('3')

    await user.click(screen.getByRole('button', { name: /place order/i }))

    expect(await screen.findByRole('heading', { name: /order confirmed/i })).toBeInTheDocument()
    expect(screen.getByText(/#42/)).toBeInTheDocument()
    expect(screen.getByText('Clean Code')).toBeInTheDocument()
    expect(screen.getByText('₹59.98')).toBeInTheDocument()
    expect(screen.getByText('₹94.97')).toBeInTheDocument()

    expect(mockedPlaceOrder).toHaveBeenCalledWith('jwt-123')
    expect(mockedGetOrder).toHaveBeenCalledWith('jwt-123', 42, expect.any(AbortSignal))
    await waitFor(() => {
      expect(screen.getByTestId('cart-count')).toHaveTextContent('0')
    })
  })

  it('retains the cart and allows retrying when checkout fails', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValueOnce(sampleCart)
    mockedPlaceOrder
      .mockRejectedValueOnce(new ApiError('Unable to place your order. Please try again.', 500))
      .mockResolvedValueOnce(sampleOrder)
    mockedGetOrder.mockResolvedValueOnce(sampleOrder)

    renderCheckoutApp()

    await screen.findByText('Clean Code')
    await user.click(screen.getByRole('button', { name: /place order/i }))

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText(/unable to place your order/i)).toBeInTheDocument()
    expect(screen.getByTestId('cart-count')).toHaveTextContent('3')
    expect(screen.getByText('Clean Code')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /place order/i }))

    expect(await screen.findByRole('heading', { name: /order confirmed/i })).toBeInTheDocument()
    expect(screen.getByTestId('cart-count')).toHaveTextContent('0')
    expect(mockedPlaceOrder).toHaveBeenCalledTimes(2)
  })

  it('retrieves a saved order directly by orderId and handles missing orders', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValueOnce({ items: [], total: 0 })
    mockedGetOrder.mockRejectedValueOnce(new ApiError('Order not found.', 404))

    renderCheckoutApp('/orders/999')

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText(/order not found/i)).toBeInTheDocument()
    expect(mockedGetOrder).toHaveBeenCalledWith('jwt-123', 999, expect.any(AbortSignal))
  })

  it('refreshes the cart when checkout returns 400 from a stale empty cart', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-123')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockedGetCart
      .mockResolvedValueOnce(sampleCart)
      .mockResolvedValueOnce({ items: [], total: 0 })
    mockedPlaceOrder.mockRejectedValueOnce(new ApiError('Your cart is empty.', 400))

    renderCheckoutApp()

    await screen.findByText('Clean Code')
    await user.click(screen.getByRole('button', { name: /place order/i }))

    expect(await screen.findByText(/your cart is empty/i)).toBeInTheDocument()
    expect(mockedGetCart).toHaveBeenCalledTimes(2)
  })
})
