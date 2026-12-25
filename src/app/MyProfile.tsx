import { useState, type FormEvent } from 'react'
import { ArrowLeft, MicVocal, Music, Pencil, Piano } from 'lucide-react'
import { Link } from 'react-router'
import { avatars, voices, type Profile, type ProfileService, type Role } from '../services/contracts'
import { Resource } from '../ui/Resource'
import { morePath } from './registry'
import './profile.css'

const roles: Record<Role, string> = {
  administrator: 'Administrator', member: 'Member', 'choir-master': 'Choir Master',
  executive: 'Executive', 'section-leader': 'Section Leader',
}

export function Avatar({ name, avatar }: Pick<Profile, 'name' | 'avatar'>) {
  const Icon = { Mic: MicVocal, Notes: Music, Piano, Initials: null }[avatar]
  const parts = name.trim().split(/\s+/)
  const initials = [parts[0], parts.length > 1 ? parts.at(-1) : '']
    .map(part => Array.from(part ?? '')[0]).join('').toUpperCase()
  return <span className="profile-avatar" role="img" aria-label={avatar + ' avatar'}>
    {Icon ? <Icon aria-hidden size={34} /> : initials || 'C'}
  </span>
}

function Editor({ initial, service }: { initial: Profile; service: ProfileService }) {
  const [profile, setProfile] = useState(initial)
  const [draft, setDraft] = useState(initial)
  const [editing, edit] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const name = draft.name.trim()
    if (name.length < 2 || !draft.voice) return setError('Enter a name and select your voice part.')
    setBusy(true)
    try {
      await service.save({ name, voice: draft.voice, avatar: draft.avatar })
      setProfile({ ...draft, name })
      setSaved(true)
      edit(false)
    } catch {
      setError('Could not save your profile. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return <article className="profile-card">
    <div className="profile-top">
      <Avatar {...(editing ? draft : profile)} />
      <div><h2>{profile.name || 'Choir member'}</h2><span>{roles[profile.role]} · {profile.status}</span></div>
    </div>
    {editing ? <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <legend>Avatar</legend>
        <div className="avatar-options">
          {avatars.map(avatar => <label key={avatar}>
            <input type="radio" name="avatar" value={avatar} checked={draft.avatar === avatar}
              onChange={() => setDraft({ ...draft, avatar })} />{avatar}
          </label>)}
        </div>
        <label>Full name<input required minLength={2} maxLength={80} value={draft.name}
          onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
        <label>Voice part<select required value={draft.voice} onChange={e => setDraft({
          ...draft, voice: voices.find(v => v === e.target.value) ?? '',
        })}>
          <option value="">Choose your part</option>
          {voices.map(v => <option key={v}>{v}</option>)}
        </select></label>
        <p>{profile.listed ? 'Your name and voice part also appear in Members.' : 'Your profile is not listed in Members.'}</p>
        {error && <p role="alert">{error}</p>}
        <div className="review-actions">
          <button type="button" onClick={() => edit(false)}>Cancel</button>
          <button type="submit">{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </fieldset>
    </form> : <>
      <dl>
        <dt>Email</dt><dd>{profile.email || 'Unavailable'}</dd>
        <dt>Voice part</dt><dd>{profile.voice || 'Not set'}</dd>
        <dt>Role</dt><dd>{roles[profile.role]}</dd>
        <dt>Account status</dt><dd>{profile.status}</dd>
        <dt>Directory</dt><dd>{profile.listed ? 'Listed' : 'Unlisted'}</dd>
      </dl>
      {saved && <p role="status">Profile saved.</p>}
      <button className="primary-action" onClick={() => {
        setDraft(profile)
        setSaved(false)
        setError('')
        edit(true)
      }}><Pencil size={17} aria-hidden /> Edit profile</button>
    </>}
  </article>
}

export function MyProfile({ service }: { service: ProfileService }) {
  return <section className="profile-view">
    <Link className="up" to={morePath}><ArrowLeft size={18} aria-hidden /> More</Link>
    <h1>My profile</h1>
    <Resource load={service.load} label="your profile">{profile => <Editor service={service} initial={profile} />}</Resource>
  </section>
}
