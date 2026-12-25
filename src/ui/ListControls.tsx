import { useRef } from 'react'
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import './list-controls.css'

export function ListSearch({ label, placeholder, value, change }: {
  label: string; placeholder: string; value: string; change: (value: string) => void
}) {
  const search = useRef<HTMLInputElement>(null)
  return <div className="list-search">
    <Search size={20} aria-hidden />
    <input ref={search} type="search" maxLength={80} placeholder={placeholder}
      aria-label={label} value={value} onChange={event => change(event.target.value)} />
    {value && <button aria-label="Clear search" onClick={() => {
      change('')
      search.current?.focus()
    }}><X size={18} aria-hidden /></button>}
  </div>
}

export function Pagination<T>({ history, next, move }: {
  history: T[]; next?: T; move: (cursors: T[]) => void
}) {
  return <div className="list-pages">
    <button disabled={!history.length} onClick={() => move(history.slice(0, -1))}>
      <ChevronLeft size={17} aria-hidden /> Previous
    </button>
    <span role="status">Page {history.length + 1}</span>
    <button disabled={!next} onClick={() => next && move([...history, next])}>
      Next <ChevronRight size={17} aria-hidden />
    </button>
  </div>
}
