import { lazy, Suspense, useEffect, useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { materials, type PracticeFile, type Song, type StorageService } from '../services/contracts'
import { Resource } from '../ui/Resource'
import './media.css'

const loadPdf = () => import('./PdfScore')
const PdfScore = lazy(loadPdf)
const label = (file: PracticeFile) => file.kind === 'PDF' ? 'PDF score' : file.kind

function AudioPlayer({ blob, name }: { blob: Blob; name: string }) {
  const [url, setUrl] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const src = URL.createObjectURL(blob)
    setUrl(src)
    return () => URL.revokeObjectURL(src)
  }, [blob])
  if (failed) return <p role="alert">This recording could not be played.</p>
  return url && <audio controls preload="metadata" aria-label={name} src={url} onError={() => setFailed(true)} />
}

function FileActions({ file, storage, saved, remove }: {
  file: PracticeFile; storage: StorageService; saved?: boolean; remove?: () => void
}) {
  const [blob, setBlob] = useState<Blob>()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const name = label(file)
  const pdf = file.kind === 'PDF'
  async function act(action: 'open' | 'save' | 'remove') {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (action === 'open') {
        setBlob(saved ? await storage.readSaved(file) : await storage.open(file))
      } else if (action === 'save') {
        if (pdf) await loadPdf()
        await storage.save(file)
        setMessage('Saved for offline use')
      } else {
        await storage.remove(file)
        remove?.()
      }
    } catch (reason) {
      setError(reason instanceof Error && reason.name === 'QuotaExceededError'
        ? 'Storage is full. Remove a download and try again.'
        : reason instanceof Error && reason.message === 'view-only'
          ? 'This file is for online use only.' : 'File unavailable. Check access and try again.')
    } finally {
      setBusy(false)
    }
  }
  return <div className="file-row">
    <div className="material">
      <strong>{saved ? file.title + ' · ' : ''}{name}</strong>
      <button disabled={busy} aria-expanded={!!blob} aria-label={(blob ? 'Close ' : pdf ? 'View ' : 'Listen to ') + name}
        onClick={() => blob ? setBlob(undefined) : void act('open')}>{blob ? 'Close' : pdf ? 'View' : 'Listen'}</button>
      <button disabled={busy} aria-label={(saved ? 'Remove ' : 'Download ') + name}
        onClick={() => void act(saved ? 'remove' : 'save')}>
        {saved ? <Trash2 size={18} aria-hidden /> : <Download size={18} aria-hidden />}
      </button>
    </div>
    {(busy || message) && <small role="status">{busy ? 'Please wait…' : message}</small>}
    {error && <p role="alert">{error}</p>}
    {blob && (pdf ? <Suspense fallback={<p role="status">Opening PDF…</p>}><PdfScore blob={blob} /></Suspense>
      : <AudioPlayer blob={blob} name={file.title + ' · ' + name} />)}
  </div>
}

export function PracticeMaterials({ song, storage }: { song: Song; storage?: StorageService }) {
  return <div className="practice">
    {materials.map(kind => {
      const file = { id: song.id, title: song.title, kind }
      return storage && song.available.includes(kind)
        ? <FileActions key={kind} file={file} storage={storage} />
        : <div className="material" key={kind}>
          <strong>{label(file)}</strong><span>{song.available.includes(kind) ? 'Listed' : 'Not added'}</span>
        </div>
    })}
  </div>
}

export function Downloads({ storage }: { storage: StorageService }) {
  const [revision, refresh] = useState(0)
  return <div className="song">
    <h1>Downloads</h1>
    <p>Available in this signed-in session. Signing out clears downloads on this device.</p>
    <section className="practice">
      <Resource key={revision} load={storage.list} label="downloads">{files => files.length
        ? files.map(file => <FileActions key={file.id + '/' + file.kind} file={file} saved storage={storage}
          remove={() => refresh(revision + 1)} />)
        : <p>No files saved on this device.</p>}</Resource>
    </section>
  </div>
}
