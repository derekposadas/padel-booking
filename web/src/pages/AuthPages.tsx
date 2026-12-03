import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import type { User } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { LogoMark } from '../components/Logo'

function useRedirectAfterAuth() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  return (user: User) => navigate(from ?? (user.role === 'ADMIN' ? '/admin' : '/reservar'), { replace: true })
}

export function LoginPage() {
  const { login } = useAuth()
  const redirect = useRedirectAfterAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      redirect(await login(email, password))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido iniciar sesión')
      setSubmitting(false)
    }
  }

  return (
    <AuthCard title="Bienvenido de nuevo" subtitle="Entra para reservar tu próxima pista.">
      <form onSubmit={onSubmit} className="form" noValidate>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <label className="field">
          <span>Email</span>
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>Contraseña</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button type="submit" className="btn btn-primary btn-block" disabled={submitting || !email || !password}>
          {submitting ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
      <p className="auth-switch">
        ¿Aún no tienes cuenta? <Link to="/registro">Crea una gratis</Link>
      </p>
      <div className="demo-hint">
        <strong>Cuentas de demostración</strong>
        <span>Jugador: jugador@padelbooking.local · jugador1234</span>
        <span>Club: admin@padelbooking.local · padel-booking</span>
      </div>
    </AuthCard>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const redirect = useRedirectAfterAuth()
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const update = (field: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [field]: event.target.value }))

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const local: Record<string, string> = {}
    if (!form.fullName.trim()) local.fullName = 'El nombre es obligatorio'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) local.email = 'El email no es válido'
    if (form.password.length < 8) local.password = 'Mínimo 8 caracteres'
    setErrors(local)
    setError(null)
    if (Object.keys(local).length > 0) return

    setSubmitting(true)
    try {
      redirect(await register({ ...form, phone: form.phone || undefined }))
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length > 0) setErrors(e.fieldErrors)
      else setError(e instanceof Error ? e.message : 'No se ha podido crear la cuenta')
      setSubmitting(false)
    }
  }

  return (
    <AuthCard title="Crea tu cuenta" subtitle="Reserva pistas en segundos, sin llamadas.">
      <form onSubmit={onSubmit} className="form" noValidate>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <Field label="Nombre y apellidos" error={errors.fullName}>
          <input autoComplete="name" value={form.fullName} onChange={update('fullName')} />
        </Field>
        <Field label="Email" error={errors.email}>
          <input type="email" autoComplete="email" value={form.email} onChange={update('email')} />
        </Field>
        <Field label="Teléfono (opcional)" error={errors.phone}>
          <input type="tel" autoComplete="tel" value={form.phone} onChange={update('phone')} />
        </Field>
        <Field label="Contraseña" error={errors.password} hint="Mínimo 8 caracteres">
          <input type="password" autoComplete="new-password" value={form.password} onChange={update('password')} />
        </Field>
        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
      </form>
      <p className="auth-switch">
        ¿Ya tienes cuenta? <Link to="/login">Entra</Link>
      </p>
    </AuthCard>
  )
}

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className={`field ${error ? 'has-error' : ''}`}>
      <span>{label}</span>
      {children}
      {error ? <small className="field-error">{error}</small> : hint && <small className="muted">{hint}</small>}
    </label>
  )
}

function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <LogoMark size={40} />
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
        {children}
      </div>
    </div>
  )
}
