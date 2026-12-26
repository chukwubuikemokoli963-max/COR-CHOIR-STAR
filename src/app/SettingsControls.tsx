import { useState } from 'react'
import { HardDrive, LockKeyhole } from 'lucide-react'
import type { Profile, ProfileService, Services, StorageService } from '../services/contracts'
import { Resource } from '../ui/Resource'
import { SignOut } from './Account'
import './settings.css'

function Privacy({ profile, service }: { profile: Profile; service: ProfileService }) {
  const [listed, setListed] = useState(profile.listed)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  async function change() {
    setBusy(true)
    setError(false)
    try {
      await service.setListed(!listed)
      setListed(!listed)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  const incomplete = !listed && (!profile.name || !profile.voice || !profile.email)
  return <>
    <p id="visibility">Active members can see your name and voice part when listed. Only you and active administrators can view your directory email.</p>
    <label>
      <input type="checkbox" checked={listed} disabled={busy || incomplete} aria-describedby="visibility"
        onChange={() => void change()} />
      List me in Members
    </label>
    {error ? <p role="alert">Could not change visibility. Reload to check your settings.</p>
      : <p role="status">{busy ? 'Saving…' : incomplete ? 'Complete your profile to join the directory.'
        : listed ? 'Listed in Members.' : 'Hidden from Members.'}</p>}
  </>
}

function ClearFiles({ storage, count }: { storage: StorageService; count: number }) {
  const [stage, change] = useState<'ready' | 'confirm' | 'busy' | 'done' | 'error'>('ready')
  async function clear() {
    change('busy')
    try {
      await storage.clearPrivateCache()
      change('done')
    } catch {
      change('error')
    }
  }
  if (stage === 'done') return <p role="status">Downloads cleared.</p>
  if (!count) return <p>No saved files on this device.</p>
  return <>
    <p>{count} saved {count === 1 ? 'file' : 'files'} on this device.</p>
    {stage === 'error' && <p role="alert">Could not clear downloads. Check device storage and retry.</p>}
    {stage === 'confirm' || stage === 'busy' ? <>
      <p>Remove all your offline scores and recordings from this device? You will need a connection to download them again.</p>
      <div className="review-actions">
        <button disabled={stage === 'busy'} onClick={() => change('ready')}>Cancel</button>
        <button disabled={stage === 'busy'} onClick={() => void clear()}>Confirm removal</button>
      </div>
    </> : <button className="sign-out" onClick={() => change('confirm')}>Clear downloads</button>}
  </>
}

export function SettingsControls({ services: { profile, storage, auth } }: { services: Services }) {
  return <>
    {profile && <section className="setting">
      <h2><LockKeyhole size={18} aria-hidden />Directory privacy</h2>
      <Resource label="privacy" load={profile.load}>{value => <Privacy profile={value} service={profile} />}</Resource>
    </section>}
    {storage && <section className="setting">
      <h2><HardDrive size={18} aria-hidden />Offline storage</h2>
      <Resource label="saved files" load={storage.list}>{files => <ClearFiles storage={storage} count={files.length} />}</Resource>
    </section>}
    <section className="setting">
      <h2>Session</h2>
      <p>Signing out also clears your downloads on this device.</p>
      <SignOut auth={auth} />
    </section>
  </>
}
