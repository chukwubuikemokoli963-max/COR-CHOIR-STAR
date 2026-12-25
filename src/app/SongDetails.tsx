import { useCallback } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, FileMusic, Headphones, History, Music2 } from 'lucide-react'
import { materials, type SongService } from '../services/contracts'
import { Resource } from '../ui/Resource'
import { musicPath } from './registry'
import './song.css'

const date = new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' })

export function SongDetails({ service }: { service: SongService }) {
  const { scoreId = '' } = useParams()
  const load = useCallback(() => service.load(scoreId), [scoreId, service])
  const history = useCallback(() => service.history(scoreId), [scoreId, service])
  return <article className="song">
    <Link className="back" to={musicPath}><ArrowLeft size={18} aria-hidden /> Music library</Link>
    <Resource key={scoreId} load={load} label="song details">{song => <>
      <div className="song-heading">
        <span><Music2 size={18} aria-hidden />{[song.category, song.voicing].filter(Boolean).join(' · ')}</span>
        <h1>{song.title}</h1>
        {song.composer && <p>{song.composer}</p>}
        {song.arranger && <p>Arranged by {song.arranger}</p>}
      </div>
      <div className="song-columns">
        <section>
          <h2><FileMusic aria-hidden />Lyrics</h2>
          <p className="lyrics">{song.lyrics || 'Lyrics have not been added.'}</p>
        </section>
        <section>
          <h2><Headphones aria-hidden />Practice materials</h2>
          {materials.map(kind => <div className="material" key={kind}>
            <strong>{kind === 'PDF' ? 'PDF score' : kind}</strong>
            <span>{song.available.includes(kind) ? 'Listed' : 'Not added'}</span>
          </div>)}
        </section>
      </div>
      <section>
        <h2><History aria-hidden />Performance history</h2>
        <Resource load={history} label="performances">{events => events.length
          ? <ol>{events.map(event => <li key={event.id}>
            <time dateTime={new Date(event.startsAt).toISOString()}>{date.format(event.startsAt)}</time>
            <div><strong>{event.title}</strong><div>{event.venue}</div></div>
          </li>)}</ol>
          : <p>No performances recorded.</p>}</Resource>
      </section>
    </>}</Resource>
  </article>
}
