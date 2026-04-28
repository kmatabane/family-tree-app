import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function AuthGuard({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="auth-loading">Loading…</div>
  if (!user) return <Navigate to="/sign-in" replace />
  return children
}
