/**
 * AuthProvider.jsx
 * Global JWT auth context for Aegis AI.
 * Persists token to localStorage, exposes: user, login(), logout(), isAuthenticated
 */
import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import client from './client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken]   = useState(() => localStorage.getItem('aegis_token') || null)
  const [user,  setUser]    = useState(() => localStorage.getItem('aegis_user')  || null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)

  // Attach token to every request when it changes
  useEffect(() => {
    if (token) {
      client.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } else {
      delete client.defaults.headers.common['Authorization']
    }
  }, [token])

  const login = useCallback(async (username, password) => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await client.post('/api/auth/login', { username, password })
      localStorage.setItem('aegis_token', data.access_token)
      localStorage.setItem('aegis_user',  data.username)
      setToken(data.access_token)
      setUser(data.username)
      return true
    } catch (e) {
      setError(e.response?.data?.detail || 'Login failed. Check your credentials.')
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('aegis_token')
    localStorage.removeItem('aegis_user')
    setToken(null)
    setUser(null)
  }, [])

  const isAuthenticated = !!token

  return (
    <AuthContext.Provider value={{ token, user, login, logout, isAuthenticated, loading, error }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
