import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import './Auth.css'

// Accepts a valid email address OR a valid username (3–20 chars, letters/numbers/underscores)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/

const VALIDATORS = {
  identifier: (v) => {
    if (!v.trim()) return 'Email or username is required'
    if (!EMAIL_RE.test(v) && !USERNAME_RE.test(v))
      return 'Enter a valid email address or username'
    return ''
  },
  password: (v) => {
    if (!v) return 'Password is required'
    if (v.length < 6) return 'Password must be at least 6 characters'
    return ''
  },
}

function SignIn() {
  const navigate = useNavigate()
  const location = useLocation()

  // Success message passed from the sign-up page after account creation
  const successMessage = location.state?.message ?? ''

  const [form, setForm] = useState({ identifier: '', password: '' })
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [authError, setAuthError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setAuthError('')
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: VALIDATORS[name](value) }))
    }
  }

  const handleBlur = (e) => {
    const { name, value } = e.target
    setTouched((prev) => ({ ...prev, [name]: true }))
    setErrors((prev) => ({ ...prev, [name]: VALIDATORS[name](value) }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const allTouched = { identifier: true, password: true }
    const newErrors = {
      identifier: VALIDATORS.identifier(form.identifier),
      password: VALIDATORS.password(form.password),
    }
    setTouched(allTouched)
    setErrors(newErrors)

    const isValid = Object.values(newErrors).every((err) => !err)
    if (!isValid) return

    setLoading(true)
    setAuthError('')

    let email = form.identifier.trim()

    // If the identifier is a username (not email format), look up the email in the
    // profiles table. NOTE: requires an `email` column in the profiles table.
    // Add it to your Supabase SQL schema:
    //   ALTER TABLE profiles ADD COLUMN email TEXT UNIQUE;
    // And update the handle_new_user trigger to also insert NEW.email.
    if (!EMAIL_RE.test(email)) {
      const { data: profileRow, error: lookupError } = await supabase
        .from('profiles')
        .select('email')
        .eq('username', email)
        .single()

      if (lookupError || !profileRow?.email) {
        setAuthError('No account found with that username or email.')
        setLoading(false)
        return
      }
      email = profileRow.email
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: form.password,
    })

    setLoading(false)

    if (error) {
      setAuthError('Incorrect username/email or password.')
    } else {
      navigate('/')
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <p className="auth-brand">GlowReview</p>
        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-subtitle">Sign in to your account</p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>

          {/* ── Success message from sign-up ── */}
          {successMessage && <p className="auth-success">{successMessage}</p>}

          {/* ── Auth-level error (wrong credentials) ── */}
          {authError && <p className="auth-error">{authError}</p>}

          <div className="field-group">
            <label className="field-label" htmlFor="identifier">
              Email or Username
            </label>
            <input
              id="identifier"
              name="identifier"
              type="text"
              className={`field-input${errors.identifier && touched.identifier ? ' field-input-error' : ''}`}
              placeholder="you@example.com or @username"
              value={form.identifier}
              onChange={handleChange}
              onBlur={handleBlur}
              autoComplete="username"
              disabled={loading}
            />
            {errors.identifier && touched.identifier && (
              <p className="field-error">{errors.identifier}</p>
            )}
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              className={`field-input${errors.password && touched.password ? ' field-input-error' : ''}`}
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              onBlur={handleBlur}
              autoComplete="current-password"
              disabled={loading}
            />
            {errors.password && touched.password && (
              <p className="field-error">{errors.password}</p>
            )}
          </div>

          <button type="submit" className="btn-primary auth-submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className="auth-switch">
          New here? <Link to="/signup">Sign up</Link>
        </p>
      </div>
    </div>
  )
}

export default SignIn
