import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, ArrowUpRight, Clock, Music2, NotebookPen } from 'lucide-react'
import type { LinkedScore, RehearsalPlan, RehearsalService, SongService, StorageService } from '../services/contracts'
import { Pagination } from '../ui/ListControls'
import { Resource } from '../ui/Resource'
import { ScheduleHeader, Timeline } from '../ui/Schedule'
import { PracticeMaterials } from './Media'
import { flags, rehearsalPath, songPath } from './registry'

type Props = { service: RehearsalService; songs?: SongService; storage?: StorageService }

function PracticeSelection({ scores, songs, storage }: {
  scores: LinkedScore[]; songs: SongService; storage?: StorageService
}) {
  const [id, select] = useState(scores[0]?.id ?? '')
  const load = useCallback(() => songs.load(id), [id, songs])
  if (!id) return <p>No published music on this page.</p>
  return <>
    <label>Choose a song
      <select value={id} onChange={event => select(event.target.value)}>
        {scores.map(score => <option key={score.id} value={score.id}>{score.title}</option>)}
      </select>
    </label>
    <Resource key={id} load={load} label="practice materials">{song => <>
      <Link className="plan-link" to={songPath(id)}>{song.title} <ArrowUpRight size={18} aria-hidden /></Link>
      <PracticeMaterials song={song} storage={storage} />
    </>}</Resource>
  </>
}

function PracticePanel({ item, service, songs, storage }: Props & { item: RehearsalPlan }) {
  const [open, toggle] = useState(false)
  const [history, move] = useState<number[]>([])
  const offset = history.at(-1) ?? 0
  const ids = item.scoreIds
  const load = useCallback(() => service.music(ids.slice(offset, offset + 10)), [service, ids, offset])
  if (!flags.music || !songs) return null
  if (!ids.length) return <p>No practice materials linked yet.</p>
  return <>
    <button className="plan-action" aria-expanded={open} onClick={() => toggle(!open)}>
      <Music2 size={18} aria-hidden />{open ? 'Close Practice Materials' : 'Open Practice Materials'}
    </button>
    {open && <section className="practice-panel">
      <Resource key={offset} load={load} label="linked music">{scores =>
        <PracticeSelection scores={scores} songs={songs} storage={storage} />}
      </Resource>
      {ids.length > 10 && <Pagination history={history} move={move}
        next={offset + 10 < ids.length ? offset + 10 : undefined} />}
    </section>}
  </>
}

export function RehearsalDetails(props: Props) {
  const { rehearsalId = '' } = useParams()
  const load = useCallback(() => props.service.load(rehearsalId), [props.service, rehearsalId])
  return <article className="plan">
    <Link className="plan-link" to={rehearsalPath}><ArrowLeft size={18} aria-hidden /> Rehearsals</Link>
    <Resource key={rehearsalId} load={load} label="rehearsal details">{item => <>
      <ScheduleHeader item={item} />
      <PracticePanel item={item} {...props} />
      <section>
        <h2><Clock size={20} aria-hidden />Schedule</h2>
        {item.schedule.length ? <Timeline items={item.schedule} start={item.startsAt} />
          : <p>The schedule has not been posted yet.</p>}
      </section>
      <section className="plan-notes">
        <h2><NotebookPen size={20} aria-hidden />Notes</h2>
        <p>{item.notes || 'No notes posted.'}</p>
      </section>
    </>}</Resource>
  </article>
}
