export interface Book {
  id: number
  title: string
  author: string
  price: number
}

export interface BookPage {
  items: Book[]
  page: number
  size: number
  totalItems: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
}

export interface GetBooksParams {
  page?: number
  size?: number
  signal?: AbortSignal
}
