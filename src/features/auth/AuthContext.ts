import { createContext } from 'react'
import type { AuthCredentials, User } from './auth.types'

export const TOKEN_STORAGE_KEY = 'bookstore.accessToken'

export interface AuthContextValue {
  user: User | null
  accessToken: string | null
  isAuthenticated: boolean
  isRestoring: boolean
  login: (credentials: AuthCredentials) => Promise<User>
  register: (credentials: AuthCredentials) => Promise<User>
  logout: () => void
  clearSession: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
