import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import type { Access, AuthService } from '../services/contracts'
import { signedOut } from '../services/auth'
import { entryRoutes } from './registry'
import './account.css'

function authMessage(error: unknown, reset: boolean) {
  switch ((error as { code?: string } | null)?.code) {
    case 'auth/too-many-requests': return 'Too many attempts. Please try again later.'
    case 'auth/popup-closed-by-user': return 'Google sign-in was cancelled.'
    case 'auth/popup-blocked': return 'Allow pop-ups for this site to sign in with Google.'
    case 'auth/network-request-failed': return 'Check your connection and try again.'
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/user-not-found': return 'Check your email and password and try again.'
    default: return reset ? 'Unable to send the reset link. Try again later.' : 'Unable to sign in. Please try again.'
  }
}

export function Credentials({ auth, reset = false }: { auth: AuthService; reset?: boolean }) {
  const email = useRef<HTMLInputElement>(null)
  const password = useRef<HTMLInputElement>(null)
  const [visible, setVisible] = useState(false)
  const [invalid, setInvalid] = useState<'email' | 'password' | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const disabled = auth === signedOut || busy

  async function run(operation: () => Promise<void>) {
    if (disabled) return
    setBusy(true)
    setError('')
    setInvalid(null)
    try {
      await operation()
      if (reset) setSent(true)
    } catch (err) {
      setError(authMessage(err, reset))
      if (password.current) password.current.value = ''
      setVisible(false)
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const field = email.current!
    const address = field.value.trim()
    const secret = password.current?.value
    if (!address || !field.validity.valid) {
      setInvalid('email')
      setError('Enter a valid email address.')
      field.focus()
    } else if (reset) {
      void run(() => auth.resetPassword(address))
    } else if (!secret) {
      setInvalid('password')
      setError('Enter your password.')
      password.current?.focus()
    } else {
      void run(() => auth.signIn(address, secret))
    }
  }

  return <section className="account-panel">
    <Link className="back-link" to={reset ? entryRoutes.signIn.path : entryRoutes.welcome.path}>
      <ArrowLeft size={18} aria-hidden /> {reset ? 'Back to sign in' : 'Back to welcome'}
    </Link>
    <h1>{reset ? 'Reset password' : 'Welcome back'}</h1>
    {sent ? <p role="status">If your email is registered, check your inbox for a password reset link.</p> : <>
      <p>{reset ? 'Enter your email to request a reset link.' : 'Sign in to your COR CHOIR account.'}</p>
      <form onSubmit={submit} noValidate aria-busy={busy}>
        <label htmlFor="email">Email address</label>
        <div className="input-row">
          <Mail size={19} aria-hidden />
          <input ref={email} id="email" type="email" autoComplete={reset ? 'email' : 'username'}
            required placeholder="you@example.com" autoCapitalize="none" readOnly={disabled}
            aria-invalid={invalid === 'email'} aria-describedby={invalid === 'email' ? 'auth-error' : undefined} />
        </div>
        {!reset && <>
          <label htmlFor="password">Password</label>
          <div className="input-row">
            <LockKeyhole size={19} aria-hidden />
            <input ref={password} id="password" type={visible ? 'text' : 'password'}
              autoComplete="current-password" required placeholder="Enter your password" readOnly={disabled}
              aria-invalid={invalid === 'password'} aria-describedby={invalid === 'password' ? 'auth-error' : undefined} />
            <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
            </button>
          </div>
          <Link className="forgot" to={entryRoutes.reset.path}>Forgot password?</Link>
        </>}
        {error && <p id="auth-error" role="alert">{error}</p>}
        {auth === signedOut && <p className="preview-note">This preview isn’t connected to an authentication service.</p>}
        <button className="primary-action" disabled={disabled} type="submit">
          {busy ? 'Please wait…' : reset ? 'Send reset link' : 'Sign in'} <ArrowRight size={19} aria-hidden />
        </button>
      </form>
      {!reset && <>
        <div className="divider">or</div>
        <button type="button" className="google-action" disabled={disabled}
          onClick={() => void run(() => auth.signInWithGoogle())}>
          <span aria-hidden>G</span> Continue with Google
        </button>
        <p className="account">New to COR CHOIR? <Link to={entryRoutes.register.path}>Sign up</Link></p>
      </>}
    </>}
  </section>
}

const messages = {
  pending: ['Awaiting approval', 'Your choir registration is under review.'],
  suspended: ['Account suspended', 'Contact a choir administrator for help.'],
  deactivated: ['Account deactivated', 'Contact a choir administrator about restoring access.'],
  rejected: ['Registration declined', 'Contact a choir administrator if you think this decision was a mistake.'],
  unregistered: ['No membership found', 'Complete your profile to request choir membership.'],
  unavailable: ['Unable to verify access', 'Check your connection and reload this page.'],
}

export function SignOut({ auth }: { auth: AuthService }) {
  const [error, setError] = useState(false)
  return <>
    <button className="sign-out" onClick={() => auth.signOut().catch(() => setError(true))}>Sign out</button>
    {error && <p role="alert">Unable to sign out. Try again.</p>}
  </>
}

export function AccountStatus({ status, auth }: { status: Exclude<Access, 'active'>; auth: AuthService }) {
  const [title, detail] = messages[status]
  return <section className="account-panel">
    <h1>{title}</h1>
    <p>{detail}</p>
    {status === 'unregistered' &&
      <Link className="primary-action" to={entryRoutes.register.path}>Complete registration</Link>}
    <SignOut auth={auth} />
  </section>
}
