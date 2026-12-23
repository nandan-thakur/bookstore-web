export const MAX_ITEM_QUANTITY = 10

export interface CartItem {
  bookId: number
  title: string
  author: string
  unitPrice: number
  quantity: number
  subtotal: number
}

export interface Cart {
  items: CartItem[]
  total: number
}
