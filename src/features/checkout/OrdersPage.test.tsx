import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/features/auth/useAuth'
import { getOrders } from './order.api'
import type { Order } from './order.types'
import { OrdersPage } from './OrdersPage'

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('./order.api', () => ({
  getOrders: vi.fn(),
}))

const mockedUseAuth = vi.mocked(useAuth)
const mockedGetOrders = vi.mocked(getOrders)

function mockSignedIn() {
  mockedUseAuth.mockReturnValue({
    user: { id: 1, email: 'reader@example.com' },
    accessToken: 'jwt-123',
    isAuthenticated: true,
    isRestoring: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    clearSession: vi.fn(),
  })
}

function mockAnonymous() {
  mockedUseAuth.mockReturnValue({
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isRestoring: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    clearSession: vi.fn(),
  })
}

const sampleOrders: Order[] = [
  {
    id: 2,
    createdAt: '2026-12-23T10:30:00Z',
    items: [
      {
        bookId: 2,
        title: 'Effective Java',
        author: 'Joshua Bloch',
        unitPrice: 34.99,
        quantity: 2,
        subtotal: 69.98,
      },
    ],
    total: 69.98,
  },
  {
    id: 1,
    createdAt: '2026-12-22T09:15:00Z',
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
  },
]

describe('OrdersPage', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('prompts anonymous visitors to sign in', () => {
    mockAnonymous()

    render(
      <MemoryRouter>
        <OrdersPage />
      </MemoryRouter>,
    )

    expect(screen.getByText(/sign in to view your orders/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login')
    expect(mockedGetOrders).not.toHaveBeenCalled()
  })

  it('renders an empty state when the user has no orders', async () => {
    mockSignedIn()
    mockedGetOrders.mockResolvedValueOnce([])

    render(
      <MemoryRouter>
        <OrdersPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText(/no orders yet/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /browse books/i })).toHaveAttribute('href', '/')
  })

  it('lists orders with totals, item counts, and links to order confirmations', async () => {
    mockSignedIn()
    mockedGetOrders.mockResolvedValueOnce(sampleOrders)

    render(
      <MemoryRouter>
        <OrdersPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Order #2')).toBeInTheDocument()
    expect(screen.getByText('Order #1')).toBeInTheDocument()
    expect(screen.getByText('2 items')).toBeInTheDocument()
    expect(screen.getByText('1 item')).toBeInTheDocument()
    expect(screen.getByText('₹69.98')).toBeInTheDocument()
    expect(screen.getByText('₹29.99')).toBeInTheDocument()

    expect(screen.getByRole('link', { name: /order #2/i })).toHaveAttribute('href', '/orders/2')
    expect(screen.getByRole('link', { name: /order #1/i })).toHaveAttribute('href', '/orders/1')
  })

  it('shows a retryable error when loading orders fails', async () => {
    const user = userEvent.setup()
    mockSignedIn()
    mockedGetOrders
      .mockRejectedValueOnce(new Error('Service unavailable'))
      .mockResolvedValueOnce(sampleOrders)

    render(
      <MemoryRouter>
        <OrdersPage />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(/service unavailable/i)

    await user.click(screen.getByRole('button', { name: /try again/i }))

    expect(await screen.findByText('Order #2')).toBeInTheDocument()
    expect(mockedGetOrders).toHaveBeenCalledTimes(2)
  })
})
