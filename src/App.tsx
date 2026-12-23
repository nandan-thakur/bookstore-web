import { useCallback, useMemo, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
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
import { CatalogPage, type CatalogNotice } from '@/features/catalog/CatalogPage'
import type { Book } from '@/features/catalog/catalog.types'

function CatalogRoute() {
  const { isAuthenticated } = useAuth()
  const { cart, addItem, updateItem, removeItem } = useCart()
  const navigate = useNavigate()
  const [notice, setNotice] = useState<CatalogNotice | null>(null)
  const [busyBookId, setBusyBookId] = useState<number | null>(null)

  const cartQuantities = useMemo(() => {
    const map = new Map<number, number>()
    if (cart) {
      for (const item of cart.items) {
        map.set(item.bookId, item.quantity)
      }
    }
    return map
  }, [cart])

  const showError = useCallback((title: string, error: unknown, fallback: string) => {
    setNotice({
      variant: 'destructive',
      title,
      description: error instanceof Error ? error.message : fallback,
    })
  }, [])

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
                from: '/',
                notice: `Sign in to add "${book.title}" to your cart.`,
              },
            })
          },
        })
        return
      }

      setBusyBookId(book.id)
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
          setBusyBookId((current) => (current === book.id ? null : current))
        })
    },
    [isAuthenticated, addItem, navigate, showError],
  )

  const handleUpdateQuantity = useCallback(
    (book: Book, quantity: number) => {
      setBusyBookId(book.id)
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
          setBusyBookId((current) => (current === book.id ? null : current))
        })
    },
    [updateItem, showError],
  )

  const handleRemoveFromCart = useCallback(
    (book: Book) => {
      setBusyBookId(book.id)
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
          setBusyBookId((current) => (current === book.id ? null : current))
        })
    },
    [removeItem, showError],
  )

  return (
    <CatalogPage
      cartQuantities={cartQuantities}
      busyBookId={busyBookId}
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
