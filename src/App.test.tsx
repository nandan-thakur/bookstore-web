import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getBooks } from '@/features/catalog/catalog.api'
import { getCurrentUser, loginUser, registerUser } from '@/features/auth/auth.api'
import { TOKEN_STORAGE_KEY } from '@/features/auth/AuthContext'
import { addCartItem, getCart, removeCartItem, updateCartItem } from '@/features/cart/cart.api'
import { ApiError } from '@/lib/api'
import App from './App'

vi.mock('@/features/catalog/catalog.api', () => ({
  getBooks: vi.fn(),
}))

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

const mockedGetBooks = vi.mocked(getBooks)
const mockedGetCurrentUser = vi.mocked(getCurrentUser)
const mockedLoginUser = vi.mocked(loginUser)
const mockedRegisterUser = vi.mocked(registerUser)
const mockedGetCart = vi.mocked(getCart)
const mockedAddCartItem = vi.mocked(addCartItem)
const mockedUpdateCartItem = vi.mocked(updateCartItem)
const mockedRemoveCartItem = vi.mocked(removeCartItem)

describe('App auth and cart integration', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/')
    sessionStorage.clear()
    vi.clearAllMocks()
    mockedGetBooks.mockResolvedValue([
      { id: 1, title: 'Clean Code', author: 'Robert C. Martin', price: 29.99 },
    ])
    mockedGetCurrentUser.mockRejectedValue(new ApiError('Unauthorized', 401))
    mockedLoginUser.mockResolvedValue({
      accessToken: 'jwt-123',
      user: { id: 1, email: 'reader@example.com' },
    })
    mockedRegisterUser.mockResolvedValue({ id: 1, email: 'reader@example.com' })
    mockedGetCart.mockResolvedValue({ items: [], total: 0 })
    mockedAddCartItem.mockResolvedValue({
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
    })
    mockedUpdateCartItem.mockResolvedValue({ items: [], total: 0 })
    mockedRemoveCartItem.mockResolvedValue(undefined)
  })

  it('prompts anonymous visitors to sign in when adding a book and navigates to login', async () => {
    const user = userEvent.setup()
    render(<App />)

    const addButton = await screen.findByRole('button', { name: /add clean code to cart/i })
    await user.click(addButton)

    const notice = await screen.findByRole('status')
    expect(notice).toHaveTextContent(/sign in to add "clean code" to your cart/i)

    await user.click(within(notice).getByRole('button', { name: /sign in/i }))

    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument()
  })

  it('shows the signed-in user in the header and clears session on sign out', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'stored-jwt')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })

    render(<App />)

    expect(await screen.findByText('reader@example.com')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /sign in/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /sign out/i }))

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument()
    })
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  it('adds a book when signed in and updates the header cart count', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'stored-jwt')
    mockedGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })

    render(<App />)

    const addButton = await screen.findByRole('button', { name: /add clean code to cart/i })
    await user.click(addButton)

    const notice = await screen.findByRole('status')
    expect(notice).toHaveTextContent(/added to cart/i)
    expect(mockedAddCartItem).toHaveBeenCalledWith('stored-jwt', 1, 1)
    expect(screen.getByRole('link', { name: /cart \(1 item\)/i })).toBeInTheDocument()
  })
})
