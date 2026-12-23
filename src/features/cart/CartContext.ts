import { createContext } from 'react'
import type { Cart } from './cart.types'

export interface CartContextValue {
  cart: Cart | null
  itemCount: number
  isLoading: boolean
  error: string | null
  refreshCart: () => Promise<Cart | null>
  addItem: (bookId: number, quantity?: number) => Promise<Cart>
  updateItem: (bookId: number, quantity: number) => Promise<Cart>
  removeItem: (bookId: number) => Promise<Cart>
  clearCart: () => void
}

export const CartContext = createContext<CartContextValue | null>(null)
