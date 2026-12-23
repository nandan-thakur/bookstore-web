import { apiRequest } from '@/lib/api'
import type { Order } from './order.types'

export function placeOrder(token: string): Promise<Order> {
  return apiRequest<Order>('/api/orders', {
    method: 'POST',
    token,
  })
}

export function getOrder(
  token: string,
  orderId: number,
  signal?: AbortSignal,
): Promise<Order> {
  return apiRequest<Order>(`/api/orders/${orderId}`, {
    token,
    signal,
  })
}
