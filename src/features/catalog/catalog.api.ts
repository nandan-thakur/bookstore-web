import { apiRequest } from '@/lib/api'
import type { Book } from './catalog.types'

export function getBooks(signal?: AbortSignal): Promise<Book[]> {
  return apiRequest<Book[]>('/api/books', { signal })
}
