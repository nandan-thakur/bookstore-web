import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiRequest } from './api'

describe('apiRequest', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('parses JSON responses and sends Accept header', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([{ id: 1, title: 'Clean Code' }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    const result = await apiRequest<Array<{ id: number; title: string }>>('/api/books')

    expect(result).toEqual([{ id: 1, title: 'Clean Code' }])
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/books',
      expect.objectContaining({
        headers: expect.any(Headers),
      }),
    )
    const headers = fetchMock.mock.calls[0][1]?.headers as Headers
    expect(headers.get('Accept')).toBe('application/json')
    expect(headers.get('Authorization')).toBeNull()
  })

  it('attaches bearer Authorization header when token is provided', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ id: 1, email: 'reader@example.com' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await apiRequest('/api/users/me', { token: 'jwt-token-123' })

    const headers = fetchMock.mock.calls[0][1]?.headers as Headers
    expect(headers.get('Authorization')).toBe('Bearer jwt-token-123')
  })

  it('throws ApiError with ProblemDetail detail on error responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 400,
          detail: 'Request validation failed.',
          errors: { quantity: 'must be positive' },
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/problem+json' },
        },
      ),
    )

    await expect(
      apiRequest('/api/cart/items', { method: 'POST', body: { quantity: 0 } }),
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      message: 'Request validation failed.',
    })
  })

  it('returns undefined for 204 No Content responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }))

    const result = await apiRequest<void>('/api/cart/items/1', { method: 'DELETE' })

    expect(result).toBeUndefined()
  })

  it('wraps network failures as ApiError', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(apiRequest('/api/books')).rejects.toBeInstanceOf(ApiError)
  })
})
