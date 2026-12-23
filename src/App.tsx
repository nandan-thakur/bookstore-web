import { useCallback, useState } from 'react'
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
  const { addItem } = useCart()
  const navigate = useNavigate()
  const [notice, setNotice] = useState<CatalogNotice | null>(null)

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
          setNotice({
            variant: 'destructive',
            title: 'Could not add book',
            description:
              error instanceof Error
                ? error.message
                : 'Unable to add this book to your cart right now.',
          })
        })
    },
    [isAuthenticated, addItem, navigate],
  )

  return (
    <CatalogPage
      onAddToCart={handleAddToCart}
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
