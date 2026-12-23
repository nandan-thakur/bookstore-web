import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, setUnauthorizedHandler } from '@/lib/api'
import { getCurrentUser, loginUser, registerUser } from './auth.api'
import type { AuthCredentials, User } from './auth.types'
import { AuthContext, TOKEN_STORAGE_KEY } from './AuthContext'

function readStoredToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

function writeStoredToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage quota or privacy-mode failures
  }
}

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [accessToken, setAccessToken] = useState<string | null>(() => readStoredToken())
  const [user, setUser] = useState<User | null>(null)
  const [isRestoring, setIsRestoring] = useState<boolean>(() => readStoredToken() !== null)

  const clearSession = useCallback(() => {
    writeStoredToken(null)
    setAccessToken(null)
    setUser(null)
    setIsRestoring(false)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(clearSession)
    return () => {
      setUnauthorizedHandler(null)
    }
  }, [clearSession])

  useEffect(() => {
    if (!accessToken || user) {
      return
    }

    const controller = new AbortController()
    let active = true

    getCurrentUser(accessToken, controller.signal)
      .then((currentUser) => {
        if (!active) return
        setUser(currentUser)
        setIsRestoring(false)
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof DOMException && error.name === 'AbortError')) {
          return
        }
        if (error instanceof ApiError && error.status === 401) {
          clearSession()
          return
        }
        setUser(null)
        setIsRestoring(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [accessToken, user, clearSession])

  const login = useCallback(async (credentials: AuthCredentials): Promise<User> => {
    const response = await loginUser(credentials)
    writeStoredToken(response.accessToken)
    setAccessToken(response.accessToken)
    setUser(response.user)
    setIsRestoring(false)
    return response.user
  }, [])

  const register = useCallback(async (credentials: AuthCredentials): Promise<User> => {
    return registerUser(credentials)
  }, [])

  const logout = useCallback(() => {
    clearSession()
  }, [clearSession])

  const value = useMemo(
    () => ({
      user,
      accessToken,
      isAuthenticated: Boolean(user && accessToken),
      isRestoring,
      login,
      register,
      logout,
      clearSession,
    }),
    [user, accessToken, isRestoring, login, register, logout, clearSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
