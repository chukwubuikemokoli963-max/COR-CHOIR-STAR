import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight, Check, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { voices, type AuthService, type Decision, type RegistrationService, type RequestSummary } from '../services/contracts'
import { signedOut } from '../services/auth'
import { SignOut } from './Account'
import { entryRoutes } from './registry'
import './registration.css'

function Progress({ step }: { step: 1 | 2 }) {
  return <div className="progress" aria-label={`Step ${step} of 2`}>
    <span aria-current={step === 1 ? 'step' : undefined}>
      <b>{step === 1 ? 1 : <Check size={16} aria-hidden />}</b> Account
    </span>
    <span aria-current={step === 2 ? 'step' : undefined}><b>2</b> Choir profile</span>
  </div>
}

export function CreateAccount({ auth }: { auth: AuthService }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const disabled = auth === signedOut || busy

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled) return
    const fields = new FormData(event.currentTarget)
    const email = String(fields.get('email')).trim().toLowerCase()
    const password = String(fields.get('password'))
    if (password !== fields.get('confirm')) {
      setError('The passwords do not match. Re-enter your password.')
      event.currentTarget.querySelector<HTMLInputElement>('#confirm')?.focus()
      return
    }
    setError('')
    setBusy(true)
    try {
      await auth.createAccount(email, password)
    } catch {
      setError('Could not create an account. If you already registered, sign in or reset your password.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="account-panel registration">
    <Link className="back-link" to={entryRoutes.welcome.path}>
      <ArrowLeft size={18} aria-hidden /> Back to welcome
    </Link>
    <Progress step={1} />
    <h1>Register</h1>
    <p>Create your sign-in, then submit your choir profile for approval.</p>
    <form onSubmit={submit} aria-busy={busy}>
      <label htmlFor="email">Email address</label>
      <div className="input-row">
        <Mail size={19} aria-hidden />
        <input id="email" name="email" required type="email" autoComplete="email" placeholder="you@example.com" readOnly={disabled} />
      </div>
      <label htmlFor="password">Password</label>
      <div className="input-row">
        <LockKeyhole size={19} aria-hidden />
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password"
          placeholder="At least 8 characters" readOnly={disabled} aria-describedby="password-help" />
      </div>
      <small id="password-help">Use at least 8 characters.</small>
      <label htmlFor="confirm">Confirm password</label>
      <div className="input-row">
        <LockKeyhole size={19} aria-hidden />
        <input id="confirm" name="confirm" type="password" required autoComplete="new-password"
          placeholder="Repeat your password" readOnly={disabled} />
      </div>
      {error && <p role="alert">{error}</p>}
      {auth === signedOut && <p className="preview-note">Registration is available in the local emulator only.</p>}
      <button type="submit" className="primary-action" disabled={disabled}>
        {busy ? 'Creating account…' : 'Continue'} <ArrowRight size={18} aria-hidden />
      </button>
    </form>
    <p className="account">Already registered or using Google? <Link to={entryRoutes.signIn.path}>Sign in</Link></p>
  </section>
}

export function ChoirProfile({ service, auth }: { service: RegistrationService; auth: AuthService }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name')).trim()
    const voice = voices.find(value => value === fields.get('voice'))
    const consent = fields.has('consent')
    if (name.length < 2 || !voice || !consent) {
      setError('Enter your full name, select a voice part and confirm your consent.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await service.apply({ name, voice, consent, listed: fields.has('listed') })
    } catch {
      setError('Could not submit your request. Check your connection and registration status before trying again.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="account-panel registration">
    <Progress step={2} />
    <h1>Choir profile</h1>
    <p>Signed in as <strong>{service.email()}</strong></p>
    <form onSubmit={submit} aria-busy={busy}>
      <label htmlFor="name">Full name</label>
      <div className="input-row">
        <UserRound size={19} aria-hidden />
        <input id="name" name="name" autoComplete="name" placeholder="First and last name"
          required minLength={2} maxLength={80} readOnly={busy} />
      </div>
      <fieldset disabled={busy}>
        <legend>Voice part</legend>
        <div className="voice-options">
          {voices.map(voice => <label key={voice}>
            <input type="radio" name="voice" value={voice} required />{voice}
          </label>)}
        </div>
      </fieldset>
      <label className="privacy">
        <input type="checkbox" name="consent" required disabled={busy} />
        <span>I agree that COR CHOIR may store my name, email and voice part for membership review and choir administration.</span>
      </label>
      <label className="privacy">
        <input type="checkbox" name="listed" disabled={busy} />
        <span>List my name and voice part in the members directory after approval. Only administrators and I can view my email. (Optional)</span>
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="primary-action" disabled={busy} type="submit">
        {busy ? 'Submitting…' : 'Submit for approval'} <ArrowRight size={18} aria-hidden />
      </button>
    </form>
    <SignOut auth={auth} />
  </section>
}

function ReviewItem({ item, service }: { item: RequestSummary; service: RegistrationService }) {
  const [choice, setChoice] = useState<Decision>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function decide(decision: Decision) {
    setBusy(true)
    setError(false)
    try {
      await service.review(item, decision)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  return <li>
    <div>
      <h3>{item.name}</h3>
      <p>{item.voice} · {item.email}</p>
      {error && <p role="alert">Review failed. Check whether this request is still pending.</p>}
    </div>
    <div className="review-actions">
      {choice ? <>
        <button disabled={busy} onClick={() => setChoice(undefined)}>Cancel</button>
        <button disabled={busy} onClick={() => decide(choice)}>
          {choice === 'approved' ? 'Confirm approval' : 'Confirm rejection'}
        </button>
      </> : <>
        <button onClick={() => setChoice('rejected')}>Reject</button>
        <button onClick={() => setChoice('approved')}>Approve</button>
      </>}
    </div>
  </li>
}

export function ReviewQueue({ service }: { service: RegistrationService }) {
  const [requests, setRequests] = useState<RequestSummary[] | null>()
  useEffect(() => service.observePending(setRequests), [service])
  return <section className="review">
    <h2>Membership requests</h2>
    {requests === undefined ? <p role="status">Loading requests…</p>
      : requests === null ? <p role="alert">Could not verify pending requests. Check your access and connection.</p>
      : requests.length === 0 ? <p role="status">No pending requests.</p>
      : <>
        <p>Check each applicant against the choir roster before approving. Up to 20 requests are shown at a time.</p>
        <ul>{requests.map(item => <ReviewItem key={item.uid} item={item} service={service} />)}</ul>
      </>}
  </section>
}
