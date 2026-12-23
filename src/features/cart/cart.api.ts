import { apiRequest } from '@/lib/api'
import type { Cart } from './cart.types'

export function getCart(token: string, signal?: AbortSignal): Promise<Cart> {
  return apiRequest<Cart>('/api/cart', {
    token,
    signal,
  })
}

export function addCartItem(
  token: string,
  bookId: number,
  quantity = 1,
): Promise<Cart> {
  return apiRequest<Cart>('/api/cart/items', {
    method: 'POST',
    token,
    body: { bookId, quantity },
  })
}

export function updateCartItem(
  token: string,
  bookId: number,
  quantity: number,
): Promise<Cart> {
  return apiRequest<Cart>(`/api/cart/items/${bookId}`, {
    method: 'PUT',
    token,
    body: { quantity },
  })
}

export function removeCartItem(token: string, bookId: number): Promise<void> {
  return apiRequest<void>(`/api/cart/items/${bookId}`, {
    method: 'DELETE',
    token,
  })
}
