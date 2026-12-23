import { apiRequest } from '@/lib/api'
import type { BookPage, GetBooksParams } from './catalog.types'

export const DEFAULT_PAGE_SIZE = 9

export function getBooks({
  page = 0,
  size = DEFAULT_PAGE_SIZE,
  signal,
}: GetBooksParams = {}): Promise<BookPage> {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  })
  return apiRequest<BookPage>(`/api/books?${params.toString()}`, { signal })
}
