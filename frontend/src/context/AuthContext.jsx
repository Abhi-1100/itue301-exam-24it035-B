import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const AuthContext = createContext(null)
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem('medislot-session')) || null } catch { return null }
  })

  const login = useCallback(async (email, password) => {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password })
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.message || 'Unable to sign in.')
    const next = { user: data.user, token: data.token, role: data.user.role }
    localStorage.setItem('medislot-session', JSON.stringify(next))
    setSession(next)
    return next
  }, [])

  const register = useCallback(async (details) => {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(details)
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.message || 'Unable to create your account.')
    return login(details.email, details.password)
  }, [login])

  const logout = useCallback(() => {
    localStorage.removeItem('medislot-session')
    setSession(null)
  }, [])

  const value = useMemo(() => ({ user: session?.user || null, token: session?.token || null, role: session?.role || null, login, register, logout }), [session, login, register, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}

export { API_URL }
