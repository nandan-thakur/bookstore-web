import { useCallback, useMemo, useState } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { useAuth } from '@/features/auth/useAuth'
import { CartPage } from '@/features/cart/CartPage'
import { CartProvider } from '@/features/cart/CartProvider'
import { useCart } from '@/features/cart/useCart'
import { CheckoutPage } from '@/features/checkout/CheckoutPage'
import { OrderConfirmation } from '@/features/checkout/OrderConfirmation'
import { OrdersPage } from '@/features/checkout/OrdersPage'
import { CatalogPage, type CatalogNotice } from '@/features/catalog/CatalogPage'
import type { Book } from '@/features/catalog/catalog.types'
import { ApiError } from '@/lib/api'

function parsePageParam(value: string | null): number {
  if (!value) return 0
  const parsed = Number.parseInt(value, 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed - 1 : 0
}

function CatalogRoute() {
  const { isAuthenticated } = useAuth()
  const { cart, addItem, updateItem, removeItem } = useCart()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [notice, setNotice] = useState<CatalogNotice | null>(null)
  const [busyBookIds, setBusyBookIds] = useState<ReadonlySet<number>>(() => new Set())

  const page = parsePageParam(searchParams.get('page'))

  const handlePageChange = useCallback(
    (nextPage: number) => {
      setNotice(null)
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (nextPage <= 0) {
            next.delete('page')
          } else {
            next.set('page', String(nextPage + 1))
          }
          return next
        },
        { replace: false },
      )
    },
    [setSearchParams],
  )

  const setBookBusy = useCallback((bookId: number, busy: boolean) => {
    setBusyBookIds((prev) => {
      const next = new Set(prev)
      if (busy) {
        next.add(bookId)
      } else {
        next.delete(bookId)
      }
      return next
    })
  }, [])

  const cartQuantities = useMemo(() => {
    const map = new Map<number, number>()
    if (cart) {
      for (const item of cart.items) {
        map.set(item.bookId, item.quantity)
      }
    }
    return map
  }, [cart])

  const showError = useCallback(
    (title: string, error: unknown, fallback: string) => {
      if (error instanceof ApiError && error.status === 401) {
        setNotice({
          variant: 'destructive',
          title: 'Session expired',
          description: 'Your session expired. Please sign in again.',
          actionLabel: 'Sign in',
          onAction: () => navigate('/login', { state: { from: '/' } }),
        })
        return
      }
      setNotice({
        variant: 'destructive',
        title,
        description: error instanceof Error ? error.message : fallback,
      })
    },
    [navigate],
  )

  const handleAddToCart = useCallback(
    (book: Book) => {
      if (!isAuthenticated) {
        setNotice({
          title: 'Sign in required',
          description: `Sign in to add "${book.title}" to your cart.`,
          actionLabel: 'Sign in',
          onAction: () => {
            navigate('/login', {
              state: {
                from: page > 0 ? `/?page=${page + 1}` : '/',
                notice: `Sign in to add "${book.title}" to your cart.`,
              },
            })
          },
        })
        return
      }

      setBookBusy(book.id, true)
      void addItem(book.id, 1)
        .then(() => {
          setNotice({
            title: 'Added to cart',
            description: `"${book.title}" has been added to your shopping cart.`,
            actionLabel: 'View cart',
            onAction: () => navigate('/cart'),
          })
        })
        .catch((error: unknown) => {
          showError(
            'Could not add book',
            error,
            'Unable to add this book to your cart right now.',
          )
        })
        .finally(() => {
          setBookBusy(book.id, false)
        })
    },
    [isAuthenticated, addItem, navigate, page, setBookBusy, showError],
  )

  const handleUpdateQuantity = useCallback(
    (book: Book, quantity: number) => {
      setBookBusy(book.id, true)
      setNotice(null)
      void updateItem(book.id, quantity)
        .catch((error: unknown) => {
          showError(
            'Could not update quantity',
            error,
            'Unable to update item quantity right now.',
          )
        })
        .finally(() => {
          setBookBusy(book.id, false)
        })
    },
    [updateItem, setBookBusy, showError],
  )

  const handleRemoveFromCart = useCallback(
    (book: Book) => {
      setBookBusy(book.id, true)
      setNotice(null)
      void removeItem(book.id)
        .catch((error: unknown) => {
          showError(
            'Could not remove book',
            error,
            'Unable to remove this book from your cart right now.',
          )
        })
        .finally(() => {
          setBookBusy(book.id, false)
        })
    },
    [removeItem, setBookBusy, showError],
  )

  return (
    <CatalogPage
      page={page}
      onPageChange={handlePageChange}
      cartQuantities={cartQuantities}
      busyBookIds={busyBookIds}
      onAddToCart={handleAddToCart}
      onUpdateQuantity={handleUpdateQuantity}
      onRemoveFromCart={handleRemoveFromCart}
      notice={notice}
      onDismissNotice={() => setNotice(null)}
    />
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppLayout>
            <Routes>
              <Route path="/" element={<CatalogRoute />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/orders/:orderId" element={<OrderConfirmation />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppLayout>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
