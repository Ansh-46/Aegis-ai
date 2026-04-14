import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import URLChecker from './pages/URLChecker'
import EmailChecker from './pages/EmailChecker'
import BehaviorMonitor from './pages/BehaviorMonitor'
import ScanHistory from './pages/ScanHistory'
import Login from './pages/Login'
import { WebSocketProvider } from './api/WebSocketProvider'
import { AuthProvider, useAuth } from './api/AuthProvider'
import './pages/URLChecker.css'

/** Wraps any route so only authenticated users can access it */
function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return children
}

/** The main authenticated shell (sidebar + pages) */
function AppShell() {
  return (
    <WebSocketProvider>
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/"         element={<Dashboard />} />
            <Route path="/url"      element={<URLChecker />} />
            <Route path="/email"    element={<EmailChecker />} />
            <Route path="/behavior" element={<BehaviorMonitor />} />
            <Route path="/history"  element={<ScanHistory />} />
            {/* Catch-all back to dashboard */}
            <Route path="*"         element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </WebSocketProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginGate />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

/** Redirects already-logged-in users away from the login page */
function LoginGate() {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) return <Navigate to="/" replace />
  return <Login />
}
