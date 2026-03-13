import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import './Auth.css'

// ── Regex Patterns ──────────────────────────────────────────────
// First / Last name: 2–50 chars, letters only (allows hyphens and apostrophes)
const NAME_RE = /^[A-Za-z][A-Za-z'\- ]{0,48}[A-Za-z]$|^[A-Za-z]{2}$/

// Username: 3–20 chars, letters, numbers, underscores — no spaces
const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/

// Email: standard format
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Password: min 8 chars, at least one uppercase, one lowercase, one digit, one special char
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&_\-#^])[A-Za-z\d@$!%*?&_\-#^]{8,}$/

// ── Validators ──────────────────────────────────────────────────
const VALIDATORS = {
  firstName: (v) => {
    if (!v.trim()) return 'First name is required'
    if (!NAME_RE.test(v.trim())) return 'First name must be 2–50 letters (hyphens and apostrophes allowed)'
    return ''
  },
  lastName: (v) => {
    if (!v.trim()) return 'Last name is required'
    if (!NAME_RE.test(v.trim())) return 'Last name must be 2–50 letters (hyphens and apostrophes allowed)'
    return ''
  },
  username: (v) => {
    if (!v.trim()) return 'Username is required'
    if (!USERNAME_RE.test(v.trim())) return 'Username must be 3–20 characters: letters, numbers, and underscores only'
    return ''
  },
  email: (v) => {
    if (!v.trim()) return 'Email address is required'
    if (!EMAIL_RE.test(v.trim())) return 'Enter a valid email address'
    return ''
  },
  password: (v) => {
    if (!v) return 'Password is required'
    if (!PASSWORD_RE.test(v))
      return 'Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a special character (@$!%*?&_-#^)'
    return ''
  },
  confirmPassword: (v, form) => {
    if (!v) return 'Please confirm your password'
    if (v !== form.password) return 'Passwords do not match'
    return ''
  },
}

const INITIAL_FORM = {
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
}

function SignUp() {
  const navigate = useNavigate()
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [authError, setAuthError] = useState('')
  const [loading, setLoading] = useState(false)

  const validate = (name, value) => {
    if (name === 'confirmPassword') return VALIDATORS.confirmPassword(value, form)
    return VALIDATORS[name](value)
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    const updatedForm = { ...form, [name]: value }
    setForm(updatedForm)
    setAuthError('')

    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validate(name, value) }))
    }
    // Re-validate confirmPassword live when password changes
    if (name === 'password' && touched.confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: VALIDATORS.confirmPassword(updatedForm.confirmPassword, updatedForm),
      }))
    }
  }

  const handleBlur = (e) => {
    const { name, value } = e.target
    setTouched((prev) => ({ ...prev, [name]: true }))
    setErrors((prev) => ({ ...prev, [name]: validate(name, value) }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Run all field validators
    const allTouched = Object.fromEntries(Object.keys(INITIAL_FORM).map((k) => [k, true]))
    const newErrors = {
      firstName: VALIDATORS.firstName(form.firstName),
      lastName: VALIDATORS.lastName(form.lastName),
      username: VALIDATORS.username(form.username),
      email: VALIDATORS.email(form.email),
      password: VALIDATORS.password(form.password),
      confirmPassword: VALIDATORS.confirmPassword(form.confirmPassword, form),
    }
    setTouched(allTouched)
    setErrors(newErrors)

    const isValid = Object.values(newErrors).every((err) => !err)
    if (!isValid) return

    setLoading(true)
    setAuthError('')

    // Check if username is already taken
    const { data: existingUsername } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', form.username.trim())
      .maybeSingle()

    if (existingUsername) {
      setErrors((prev) => ({ ...prev, username: 'Username is already taken' }))
      setLoading(false)
      return
    }

    // Create the auth user — the handle_new_user trigger will auto-insert into profiles
    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        data: {
          username: form.username.trim(),
          display_name: `${form.firstName.trim()} ${form.lastName.trim()}`,
        },
      },
    })

    setLoading(false)

    if (error) {
      if (error.message.toLowerCase().includes('already registered')) {
        setAuthError('An account with that email already exists.')
      } else {
        setAuthError(error.message)
      }
      return
    }

    // data.session is null when email confirmation is required;
    // non-null when confirmation is disabled in Supabase dashboard.
    const message = data.session
      ? 'Account created! Please sign in.'
      : 'Account created! Check your email to confirm your account, then sign in.'

    navigate('/signin', { state: { message } })
  }

  const fieldProps = (name, type = 'text', placeholder = '') => ({
    id: name,
    name,
    type,
    placeholder,
    value: form[name],
    onChange: handleChange,
    onBlur: handleBlur,
    disabled: loading,
    className: `field-input${errors[name] && touched[name] ? ' field-input-error' : ''}`,
  })

  return (
    <div className="auth-page">
      <div className="auth-card">
        <p className="auth-brand">GlowReview</p>
        <h1 className="auth-title">Create an account</h1>
        <p className="auth-subtitle">Join the GlowReview community</p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>

          {/* ── Auth-level error ── */}
          {authError && <p className="auth-error">{authError}</p>}

          {/* ── Name Row ── */}
          <div className="form-row">
            <div className="field-group">
              <label className="field-label" htmlFor="firstName">First Name</label>
              <input {...fieldProps('firstName', 'text', 'Jane')} autoComplete="given-name" />
              {errors.firstName && touched.firstName && (
                <p className="field-error">{errors.firstName}</p>
              )}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="lastName">Last Name</label>
              <input {...fieldProps('lastName', 'text', 'Doe')} autoComplete="family-name" />
              {errors.lastName && touched.lastName && (
                <p className="field-error">{errors.lastName}</p>
              )}
            </div>
          </div>

          {/* ── Username ── */}
          <div className="field-group">
            <label className="field-label" htmlFor="username">Username</label>
            <input {...fieldProps('username', 'text', 'janedoe_beauty')} autoComplete="username" />
            {errors.username && touched.username ? (
              <p className="field-error">{errors.username}</p>
            ) : (
              <p className="field-hint">3–20 characters · letters, numbers, and underscores only</p>
            )}
          </div>

          {/* ── Email ── */}
          <div className="field-group">
            <label className="field-label" htmlFor="email">Email Address</label>
            <input {...fieldProps('email', 'email', 'you@example.com')} autoComplete="email" />
            {errors.email && touched.email && (
              <p className="field-error">{errors.email}</p>
            )}
          </div>

          {/* ── Password ── */}
          <div className="field-group">
            <label className="field-label" htmlFor="password">Create Password</label>
            <input {...fieldProps('password', 'password', 'Min. 8 characters')} autoComplete="new-password" />
            {errors.password && touched.password ? (
              <p className="field-error">{errors.password}</p>
            ) : (
              <p className="field-hint">
                At least 8 characters · uppercase · lowercase · number · special character
              </p>
            )}
          </div>

          {/* ── Confirm Password ── */}
          <div className="field-group">
            <label className="field-label" htmlFor="confirmPassword">Confirm Password</label>
            <input {...fieldProps('confirmPassword', 'password', 'Re-enter your password')} autoComplete="new-password" />
            {errors.confirmPassword && touched.confirmPassword && (
              <p className="field-error">{errors.confirmPassword}</p>
            )}
          </div>

          <button type="submit" className="btn-primary auth-submit" disabled={loading}>
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/signin">Sign in</Link>
        </p>
      </div>
    </div>
  )
}

export default SignUp
