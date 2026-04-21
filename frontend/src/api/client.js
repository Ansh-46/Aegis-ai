import axios from 'axios'

const client = axios.create({
  baseURL: 'http://localhost:8000',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// Restore JWT token on initial load (survives page refreshes)
const savedToken = localStorage.getItem('aegis_token')
if (savedToken) {
  client.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`
}

// Global 401 interceptor — clear stale token and redirect to login
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('aegis_token')
      localStorage.removeItem('aegis_user')
      delete client.defaults.headers.common['Authorization']
      // Navigate to login without a hard reload if possible
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default client
