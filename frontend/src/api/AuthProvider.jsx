/**
 * AuthProvider.jsx
 * Global JWT auth context for Aegis AI.
 * Persists token to localStorage, exposes: user, login(), logout(), isAuthenticated
 */
import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import client from './client'

const AuthContext = createContext(null)

/** Decode a JWT payload and check if it has expired (client-side fast-path). */
function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.exp * 1000 < Date.now()
  } catch {
    return true   // treat malformed token as expired
  }
}

/** Read stored credentials and clear them if the token is already expired. */
function getInitialAuth() {
  const token = localStorage.getItem('aegis_token')
  const user  = localStorage.getItem('aegis_user')
  if (token && isTokenExpired(token)) {
    localStorage.removeItem('aegis_token')
    localStorage.removeItem('aegis_user')
    return { token: null, user: null }
  }
  return { token, user }
}

export function AuthProvider({ children }) {
  const init = getInitialAuth()
  const [token, setToken]     = useState(init.token)
  const [user,  setUser]      = useState(init.user)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)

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
