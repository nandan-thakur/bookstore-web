import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getBooks } from './catalog.api'
import type { Book } from './catalog.types'
import { CatalogPage } from './CatalogPage'

vi.mock('./catalog.api', () => ({
  getBooks: vi.fn(),
}))

const mockedGetBooks = vi.mocked(getBooks)

const sampleBooks: Book[] = [
  { id: 1, title: 'Clean Code', author: 'Robert C. Martin', price: 29.99 },
  { id: 2, title: 'Effective Java', author: 'Joshua Bloch', price: 34.99 },
  {
    id: 3,
    title: 'Head First Design Patterns',
    author: 'Eric Freeman and Elisabeth Robson',
    price: 32.5,
  },
]

describe('CatalogPage', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('shows a loading state before the catalog resolves', () => {
    mockedGetBooks.mockImplementation(() => new Promise(() => {}))

    render(<CatalogPage />)

    expect(screen.getByText(/loading books/i)).toBeInTheDocument()
  })

  it('renders books with title, author, formatted price, and add-to-cart control', async () => {
    mockedGetBooks.mockResolvedValueOnce(sampleBooks)

    render(<CatalogPage />)

    expect(await screen.findByText('Clean Code')).toBeInTheDocument()
    expect(screen.getByText('Robert C. Martin')).toBeInTheDocument()
    expect(screen.getByText('$29.99')).toBeInTheDocument()

    expect(screen.getByText('Effective Java')).toBeInTheDocument()
    expect(screen.getByText('Joshua Bloch')).toBeInTheDocument()
    expect(screen.getByText('$34.99')).toBeInTheDocument()

    expect(screen.getByText('Head First Design Patterns')).toBeInTheDocument()
    expect(screen.getByText('$32.50')).toBeInTheDocument()

    expect(screen.getByText(/3 books/i)).toBeInTheDocument()

    const addButtons = screen.getAllByRole('button', { name: /add .* to cart/i })
    expect(addButtons).toHaveLength(3)
  })

  it('renders an empty state when no books are returned', async () => {
    mockedGetBooks.mockResolvedValueOnce([])

    render(<CatalogPage />)

    expect(await screen.findByText(/no books available/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /add .* to cart/i })).not.toBeInTheDocument()
  })

  it('shows an error alert when loading fails and allows retrying', async () => {
    const user = userEvent.setup()
    mockedGetBooks
      .mockRejectedValueOnce(new Error('Unable to reach the bookstore service.'))
      .mockResolvedValueOnce(sampleBooks)

    render(<CatalogPage />)

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText(/unable to reach the bookstore service/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /try again/i }))

    expect(await screen.findByText('Clean Code')).toBeInTheDocument()
    expect(mockedGetBooks).toHaveBeenCalledTimes(2)
  })

  it('invokes onAddToCart when provided', async () => {
    const user = userEvent.setup()
    const onAddToCart = vi.fn()
    mockedGetBooks.mockResolvedValueOnce([sampleBooks[0]])

    render(<CatalogPage onAddToCart={onAddToCart} />)

    const addButton = await screen.findByRole('button', { name: /add clean code to cart/i })
    await user.click(addButton)

    expect(onAddToCart).toHaveBeenCalledWith(sampleBooks[0])
  })

  it('shows a helpful notice when adding to cart without a handler', async () => {
    const user = userEvent.setup()
    mockedGetBooks.mockResolvedValueOnce([sampleBooks[0]])

    render(<CatalogPage />)

    const addButton = await screen.findByRole('button', { name: /add clean code to cart/i })
    await user.click(addButton)

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/sign in/i)
    })
  })
})
