import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { addCartItem, getCart, removeCartItem, updateCartItem } from './cart.api'
import type { Cart } from './cart.types'
import { CartContext } from './CartContext'

interface ScopedCartState {
  token: string
  data: Cart
}

interface ScopedErrorState {
  token: string
  message: string
}

interface CartProviderProps {
  children: ReactNode
}

export function CartProvider({ children }: CartProviderProps) {
  const { accessToken, isAuthenticated } = useAuth()
  const [cartState, setCartState] = useState<ScopedCartState | null>(null)
  const [errorState, setErrorState] = useState<ScopedErrorState | null>(null)
  const [loadingToken, setLoadingToken] = useState<string | null>(null)
  const [reloadCount, setReloadCount] = useState(0)

  const activeToken = isAuthenticated && accessToken ? accessToken : null

  useEffect(() => {
    if (!activeToken) {
      return
    }

    const controller = new AbortController()
    let active = true

    getCart(activeToken, controller.signal)
      .then((data) => {
        if (!active) return
        setCartState({ token: activeToken, data })
        setErrorState(null)
        setLoadingToken((current) => (current === activeToken ? null : current))
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof DOMException && error.name === 'AbortError')) {
          return
        }
        const message =
          error instanceof Error ? error.message : 'Unable to load your shopping cart.'
        setErrorState({ token: activeToken, message })
        setLoadingToken((current) => (current === activeToken ? null : current))
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [activeToken, reloadCount])

  const requireToken = useCallback((): string => {
    if (!activeToken) {
      throw new Error('Sign in required to manage your shopping cart.')
    }
    return activeToken
  }, [activeToken])

  const refreshCart = useCallback(async (): Promise<Cart | null> => {
    if (!activeToken) {
      return null
    }
    setLoadingToken(activeToken)
    setErrorState(null)
    try {
      const data = await getCart(activeToken)
      setCartState({ token: activeToken, data })
      return data
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to load your shopping cart.'
      setErrorState({ token: activeToken, message })
      setReloadCount((count) => count + 1)
      throw error
    } finally {
      setLoadingToken((current) => (current === activeToken ? null : current))
    }
  }, [activeToken])

  const addItem = useCallback(
    async (bookId: number, quantity = 1): Promise<Cart> => {
      const token = requireToken()
      const data = await addCartItem(token, bookId, quantity)
      setCartState({ token, data })
      setErrorState(null)
      return data
    },
    [requireToken],
  )

  const updateItem = useCallback(
    async (bookId: number, quantity: number): Promise<Cart> => {
      const token = requireToken()
      const data = await updateCartItem(token, bookId, quantity)
      setCartState({ token, data })
      setErrorState(null)
      return data
    },
    [requireToken],
  )

  const removeItem = useCallback(
    async (bookId: number): Promise<Cart> => {
      const token = requireToken()
      await removeCartItem(token, bookId)
      const data = await getCart(token)
      setCartState({ token, data })
      setErrorState(null)
      return data
    },
    [requireToken],
  )

  const clearCart = useCallback(() => {
    setCartState(null)
    setErrorState(null)
    setLoadingToken(null)
  }, [])

  const cart = activeToken && cartState?.token === activeToken ? cartState.data : null
  const error = activeToken && errorState?.token === activeToken ? errorState.message : null
  const isLoading = Boolean(
    activeToken && (loadingToken === activeToken || (cart === null && error === null)),
  )
  const itemCount = useMemo(
    () => (cart ? cart.items.reduce((sum, item) => sum + item.quantity, 0) : 0),
    [cart],
  )

  const value = useMemo(
    () => ({
      cart,
      itemCount,
      isLoading,
      error,
      refreshCart,
      addItem,
      updateItem,
      removeItem,
      clearCart,
    }),
    [cart, itemCount, isLoading, error, refreshCart, addItem, updateItem, removeItem, clearCart],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
