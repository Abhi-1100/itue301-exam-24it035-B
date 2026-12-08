import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { login, register, token, role } = useAuth()
  const navigate = useNavigate()
  const [isRegistering, setIsRegistering] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (token) return <Navigate to={role === 'doctor' ? '/doctor' : '/book'} replace />
  function change(event) { setForm({ ...form, [event.target.name]: event.target.value }) }
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      const session = isRegistering ? await register(form) : await login(form.email, form.password)
      navigate(session.role === 'doctor' ? '/doctor' : '/book', { replace: true })
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <main className="auth-screen">
    <section className="auth-intro"><div className="auth-brand"><span className="brand__mark">M</span> MediSlot</div><div className="auth-intro__copy"><span className="eyebrow">Clinic appointments</span><h1>Clinic appointments for patients</h1><p>Find a specialist, choose a time and keep your appointments in one place.</p><div className="auth-fact"><span className="fact-dot"/><span>Appointments available from 09:00</span></div></div><div className="auth-intro__footer">A clear path from booking to check-in.</div></section>
    <section className="auth-form-wrap"><form className="auth-form" onSubmit={submit}>
      <div><span className="eyebrow">{isRegistering ? 'New patient' : 'Welcome back'}</span><h2>{isRegistering ? 'Create your account' : 'Sign in to MediSlot'}</h2><p>{isRegistering ? 'Set up your patient profile to book a visit.' : 'Use your account to manage upcoming visits.'}</p></div>
      {isRegistering && <label>Full name<input name="name" value={form.name} onChange={change} autoComplete="name" required /></label>}
      <label>Email address<input name="email" type="email" value={form.email} onChange={change} autoComplete="email" required /></label>
      {isRegistering && <label>Phone number<input name="phone" type="tel" value={form.phone} onChange={change} pattern="[0-9]{10}" autoComplete="tel" required /></label>}
      <label>Password<input name="password" type="password" value={form.password} onChange={change} autoComplete={isRegistering ? 'new-password' : 'current-password'} minLength="8" required /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button--primary button--wide" disabled={busy}>{busy ? 'Please wait…' : isRegistering ? 'Create patient account' : 'Sign in'} <span aria-hidden="true">→</span></button>
      <p className="form-switch">{isRegistering ? 'Already have an account?' : 'New to MediSlot?'} <button type="button" onClick={() => { setIsRegistering(!isRegistering); setError('') }}>{isRegistering ? 'Sign in' : 'Create an account'}</button></p>
    </form></section>
  </main>
}
