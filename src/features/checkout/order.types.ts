export interface OrderItem {
  bookId: number
  title: string
  author: string
  unitPrice: number
  quantity: number
  subtotal: number
}

export interface Order {
  id: number
  createdAt: string
  items: OrderItem[]
  total: number
}
