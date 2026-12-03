import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../api/api'
import { setUnauthorizedListener, tokenStorage } from '../api/client'
import type { RegisterRequest, User } from '../api/types'

interface AuthState {
  user: User | null
  /** true mientras se comprueba el token guardado al abrir la web */
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  register: (data: RegisterRequest) => Promise<User>
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => tokenStorage.get() !== null)

  const logout = useCallback(() => {
    tokenStorage.set(null)
    setUser(null)
    queryClient.clear()
  }, [queryClient])

  // Si hay un token guardado, se valida pidiendo el usuario actual
  useEffect(() => {
    if (!tokenStorage.get()) return
    let cancelled = false
    api
      .me()
      .then((me) => !cancelled && setUser(me))
      .catch(() => !cancelled && tokenStorage.set(null))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setUnauthorizedListener(logout)
    return () => setUnauthorizedListener(null)
  }, [logout])

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.login(email, password)
    tokenStorage.set(response.token)
    setUser(response.user)
    return response.user
  }, [])

  const register = useCallback(async (data: RegisterRequest) => {
    const response = await api.register(data)
    tokenStorage.set(response.token)
    setUser(response.user)
    return response.user
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return context
}
