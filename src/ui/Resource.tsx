import { useEffect, useState, type ReactNode } from 'react'

export function Resource<T>({ load, label, children }: {
  load: () => Promise<T>
  label: string
  children: (value: T) => ReactNode
}) {
  const [attempt, retry] = useState(0)
  const [state, setState] = useState<{ value: T } | 'error' | 'loading'>('loading')
  useEffect(() => {
    let live = true
    setState('loading')
    load().then(value => { if (live) setState({ value }) })
      .catch(() => { if (live) setState('error') })
    return () => { live = false }
  }, [load, attempt])

  if (state === 'loading') return <p role="status">Loading {label}…</p>
  if (state === 'error') return <p role="alert">Could not load {label}. <button className="sign-out" onClick={() => retry(attempt + 1)}>Retry</button></p>
  return children(state.value)
}
