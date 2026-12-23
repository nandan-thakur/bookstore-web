import { useCallback, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { useAuth } from '@/features/auth/useAuth'
import { CatalogPage, type CatalogNotice } from '@/features/catalog/CatalogPage'
import type { Book } from '@/features/catalog/catalog.types'

function CatalogRoute() {
  const { isAuthenticated } = useAuth()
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

      setNotice({
        title: 'Cart unavailable',
        description: `Shopping cart is not available yet for "${book.title}".`,
      })
    },
    [isAuthenticated, navigate],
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
        <AppLayout>
          <Routes>
            <Route path="/" element={<CatalogRoute />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
