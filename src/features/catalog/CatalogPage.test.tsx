import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getBooks } from './catalog.api'
import type { Book, BookPage } from './catalog.types'
import { CatalogPage } from './CatalogPage'

vi.mock('./catalog.api', () => ({
  DEFAULT_PAGE_SIZE: 9,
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

function makePage(items: Book[], overrides: Partial<BookPage> = {}): BookPage {
  return {
    items,
    page: 0,
    size: 9,
    totalItems: items.length,
    totalPages: items.length === 0 ? 0 : 1,
    hasNext: false,
    hasPrevious: false,
    ...overrides,
  }
}

describe('CatalogPage', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('shows a loading state before the catalog resolves', () => {
    mockedGetBooks.mockImplementation(() => new Promise(() => {}))

    render(<CatalogPage />)

    expect(screen.getByText(/loading books/i)).toBeInTheDocument()
  })

  it('renders books with title, author, INR price, and add-to-cart control', async () => {
    mockedGetBooks.mockResolvedValueOnce(makePage(sampleBooks))

    render(<CatalogPage />)

    expect(await screen.findByText('Clean Code')).toBeInTheDocument()
    expect(screen.getByText('Robert C. Martin')).toBeInTheDocument()
    expect(screen.getByText('₹29.99')).toBeInTheDocument()

    expect(screen.getByText('Effective Java')).toBeInTheDocument()
    expect(screen.getByText('Joshua Bloch')).toBeInTheDocument()
    expect(screen.getByText('₹34.99')).toBeInTheDocument()

    expect(screen.getByText('Head First Design Patterns')).toBeInTheDocument()
    expect(screen.getByText('₹32.50')).toBeInTheDocument()

    expect(screen.getByText(/3 books/i)).toBeInTheDocument()

    const addButtons = screen.getAllByRole('button', { name: /add .* to cart/i })
    expect(addButtons).toHaveLength(3)
  })

  it('renders an inline quantity stepper and badge when a book is already in the cart', async () => {
    const user = userEvent.setup()
    const onUpdateQuantity = vi.fn()
    const onRemoveFromCart = vi.fn()
    mockedGetBooks.mockResolvedValueOnce(makePage(sampleBooks.slice(0, 2)))

    render(
      <CatalogPage
        cartQuantities={
          new Map([
            [1, 2],
            [2, 1],
          ])
        }
        onUpdateQuantity={onUpdateQuantity}
        onRemoveFromCart={onRemoveFromCart}
      />,
    )

    expect(await screen.findByText('2 in cart')).toBeInTheDocument()
    expect(screen.getByText('1 in cart')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /add clean code to cart/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /increase quantity of clean code/i }))
    expect(onUpdateQuantity).toHaveBeenCalledWith(sampleBooks[0], 3)

    await user.click(screen.getByRole('button', { name: /decrease quantity of clean code/i }))
    expect(onUpdateQuantity).toHaveBeenCalledWith(sampleBooks[0], 1)

    await user.click(screen.getByRole('button', { name: /decrease quantity of effective java/i }))
    expect(onRemoveFromCart).toHaveBeenCalledWith(sampleBooks[1])
  })

  it('supports navigating between paginated book pages', async () => {
    const user = userEvent.setup()
    const page1 = makePage([sampleBooks[0]], {
      page: 0,
      size: 1,
      totalItems: 2,
      totalPages: 2,
      hasNext: true,
      hasPrevious: false,
    })
    const page2 = makePage([sampleBooks[1]], {
      page: 1,
      size: 1,
      totalItems: 2,
      totalPages: 2,
      hasNext: false,
      hasPrevious: true,
    })

    mockedGetBooks.mockResolvedValueOnce(page1).mockResolvedValueOnce(page2)

    render(<CatalogPage pageSize={1} />)

    expect(await screen.findByText('Clean Code')).toBeInTheDocument()
    expect(screen.getByText(/showing 1–1 of 2 books/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /page 1/i })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: /page 1/i })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: /next/i }))

    expect(await screen.findByText('Effective Java')).toBeInTheDocument()
    expect(screen.getByText(/showing 2–2 of 2 books/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /page 2/i })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: /page 2/i })).toBeDisabled()
    expect(mockedGetBooks).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, size: 1 }),
    )
  })

  it('renders an empty state when no books are returned', async () => {
    mockedGetBooks.mockResolvedValueOnce(makePage([]))

    render(<CatalogPage />)

    expect(await screen.findByText(/no books available/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /add .* to cart/i })).not.toBeInTheDocument()
  })

  it('shows an error alert when loading fails and allows retrying', async () => {
    const user = userEvent.setup()
    mockedGetBooks
      .mockRejectedValueOnce(new Error('Unable to reach the bookstore service.'))
      .mockResolvedValueOnce(makePage(sampleBooks))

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
    mockedGetBooks.mockResolvedValueOnce(makePage([sampleBooks[0]]))

    render(<CatalogPage onAddToCart={onAddToCart} />)

    const addButton = await screen.findByRole('button', { name: /add clean code to cart/i })
    await user.click(addButton)

    expect(onAddToCart).toHaveBeenCalledWith(sampleBooks[0])
  })

  it('shows a helpful notice when adding to cart without a handler', async () => {
    const user = userEvent.setup()
    mockedGetBooks.mockResolvedValueOnce(makePage([sampleBooks[0]]))

    render(<CatalogPage />)

    const addButton = await screen.findByRole('button', { name: /add clean code to cart/i })
    await user.click(addButton)

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/sign in/i)
    })
  })

  it('disables increment when a book reaches the maximum quantity of 10', async () => {
    mockedGetBooks.mockResolvedValueOnce(makePage([sampleBooks[0]]))

    render(<CatalogPage cartQuantities={new Map([[1, 10]])} />)

    expect(await screen.findByText('10 in cart')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /increase quantity of clean code/i })).toBeDisabled()
  })

  it('shows a recovery message when the requested page is out of range', async () => {
    const user = userEvent.setup()
    mockedGetBooks
      .mockResolvedValueOnce(
        makePage([], {
          page: 5,
          size: 9,
          totalItems: 20,
          totalPages: 3,
          hasNext: false,
          hasPrevious: true,
        }),
      )
      .mockResolvedValueOnce(
        makePage([sampleBooks[0]], {
          page: 0,
          size: 9,
          totalItems: 20,
          totalPages: 3,
          hasNext: true,
          hasPrevious: false,
        }),
      )

    const onPageChange = vi.fn()
    render(<CatalogPage page={5} onPageChange={onPageChange} />)

    expect(await screen.findByText(/page out of range/i)).toBeInTheDocument()
    expect(screen.queryByText(/no books available/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /go to first page/i }))
    expect(onPageChange).toHaveBeenCalledWith(0)
  })
})
