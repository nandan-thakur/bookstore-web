import { apiRequest } from '@/lib/api'
import type { AuthCredentials, LoginResponse, User } from './auth.types'

export function registerUser(credentials: AuthCredentials): Promise<User> {
  return apiRequest<User>('/api/auth/register', {
    method: 'POST',
    body: credentials,
  })
}

export function loginUser(credentials: AuthCredentials): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: credentials,
  })
}

export function getCurrentUser(token: string, signal?: AbortSignal): Promise<User> {
  return apiRequest<User>('/api/users/me', {
    token,
    signal,
  })
}
