import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { songPath } from './registry'
import { BookOpen, CircleCheck, Cloud, CloudOff, Heart, LibraryBig, Music2, Piano } from 'lucide-react'
import { categories, type LibraryService, type Score, type ScoreCursor, type ScoreFilter } from '../services/contracts'
import { ListSearch, Pagination } from '../ui/ListControls'
import './library.css'

const initial = { prefix: '', category: '' }
type Page = Awaited<ReturnType<LibraryService['page']>>

function ScoreRow({ score, save, disabled }: {
  score: Score; save: () => void; disabled: boolean
}) {
  const Art = score.category === 'Hymn' ? BookOpen : score.category === 'Classical' ? Piano : Music2
  const Status = score.download === 'Downloaded' ? CircleCheck : score.download === 'Not downloaded' ? Cloud : CloudOff
  return <li>
    <span className="score-cover"><Art aria-hidden size={25} /></span>
    <div>
      <strong><Link to={songPath(score.id)}>{score.title}</Link></strong>
      <span>{[score.composer, score.category].filter(Boolean).join(' · ')}</span>
      <small><Status aria-hidden size={14} />{score.download}</small>
    </div>
    <button className="save-score" disabled={disabled} onClick={save}
      aria-pressed={score.favorite} aria-label={'Favorite ' + score.title}>
      <Heart aria-hidden size={21} fill={score.favorite ? 'currentColor' : 'none'} />
    </button>
  </li>
}

export function Library({ service }: { service: LibraryService }) {
  const [filter, setFilter] = useState<ScoreFilter>(initial)
  const [history, setHistory] = useState<ScoreCursor[]>([])
  const [page, setPage] = useState<Page | null>()
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const favorites = filter === 'favorites'

  function move(cursors: ScoreCursor[], nextFilter?: ScoreFilter) {
    setFailed(false)
    setPage(undefined)
    setHistory(cursors)
    if (nextFilter) setFilter(nextFilter)
    else title.current?.focus()
  }

  useEffect(() => {
    if (saving || page !== undefined) return
    let current = true
    const timer = setTimeout(() => {
      service.page(filter, history.at(-1)).then(result => {
        if (current) setPage(result)
      }).catch(() => { if (current) setPage(null) })
    }, filter !== 'favorites' && filter.prefix && !history.length ? 300 : 0)
    return () => { current = false; clearTimeout(timer) }
  }, [filter, history, service, saving, page])

  async function toggle(score: Score) {
    if (!page || saving) return
    setFailed(false)
    setSaving(true)
    try {
      await service.setFavorite(score.id, !score.favorite)
      setPage(current => current !== page ? current : {
        ...page, scores: favorites ? page.scores.filter(item => item !== score)
          : page.scores.map(item => item === score ? { ...item, favorite: !item.favorite } : item),
      })
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return <section className="library">
    <h1 ref={title} tabIndex={-1}>Music library</h1>
    <div className="collections" role="group" aria-label="Collection">
      <button disabled={saving} aria-pressed={!favorites} onClick={() => favorites && move([], initial)}>
        <LibraryBig size={18} aria-hidden /> All scores
      </button>
      <button disabled={saving} aria-pressed={favorites} onClick={() => !favorites && move([], 'favorites')}>
        <Heart size={17} aria-hidden /> Favorites
      </button>
    </div>
    {!favorites && <div className="score-filters">
      <ListSearch label="Search by title" placeholder="Start typing a title" value={filter.prefix}
        change={prefix => move([], { ...filter, prefix })} />
      <select aria-label="Category" value={filter.category}
        onChange={event => move([], { ...filter, category: event.target.value })}>
        <option value="">All categories</option>
        {categories.map(item => <option key={item}>{item}</option>)}
      </select>
    </div>}
    {failed && <p role="alert">Could not update favorites. Try again.</p>}
    {page === undefined ? <p role="status">Loading scores…</p>
      : page === null ? <p role="alert">Could not load scores. <button onClick={() => move([...history])}>Retry</button></p>
      : <>
        {page.scores.length ? <ul aria-label="Scores" aria-busy={saving}>
          {page.scores.map(score => <ScoreRow key={score.id} score={score} disabled={saving} save={() => toggle(score)} />)}
        </ul> : <div className="empty-scores">
          <Music2 size={32} aria-hidden />
          <p role="status">{history.length || page.next ? 'No published scores on this page.'
            : favorites ? 'Select a heart in All scores to save a favorite.'
            : filter.prefix || filter.category ? 'No matching scores.' : 'No scores have been published yet.'}</p>
          {!favorites && (filter.prefix || filter.category) &&
            <button onClick={() => move([], initial)}>Clear filters</button>}
        </div>}
        {(history.length > 0 || page.next) && <Pagination history={history} next={page.next} move={move} />}
      </>}
  </section>
}
