import { createContext, useContext, useEffect, useState } from 'react'
import {
  signIn,
  signOut,
  signUp,
  confirmSignUp,
  getCurrentUser,
  fetchAuthSession,
} from 'aws-amplify/auth'

const USE_LOCAL_AUTH = import.meta.env.VITE_USE_LOCAL_AUTH === 'true'

const LOCAL_USER = { username: 'dev', email: 'dev@localhost', sub: 'local-dev-user' }

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (USE_LOCAL_AUTH) {
      setUser(LOCAL_USER)
      setLoading(false)
      return
    }
    getCurrentUser()
      .then((u) => setUser({ username: u.username, email: u.signInDetails?.loginId, sub: u.userId }))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  async function login(email, password) {
    if (USE_LOCAL_AUTH) {
      setUser(LOCAL_USER)
      return { isSignedIn: true }
    }
    const result = await signIn({ username: email, password })
    if (result.isSignedIn) {
      await _syncToken(email)
    }
    return result
  }

  async function logout() {
    if (!USE_LOCAL_AUTH) {
      await signOut()
      localStorage.removeItem('access_token')
    }
    setUser(null)
  }

  async function register(email, password) {
    if (USE_LOCAL_AUTH) return
    return signUp({ username: email, password, options: { userAttributes: { email } } })
  }

  async function confirmRegistration(email, code) {
    if (USE_LOCAL_AUTH) return
    return confirmSignUp({ username: email, confirmationCode: code })
  }

  // Pull a fresh access token from Amplify and persist it for the API interceptor
  async function _syncToken(email) {
    const { tokens } = await fetchAuthSession()
    localStorage.setItem('access_token', tokens.accessToken.toString())
    const u = await getCurrentUser()
    setUser({ username: u.username, email, sub: u.userId })
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register, confirmRegistration }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
