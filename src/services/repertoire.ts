import { collection, getDocsFromServer, limit, query, where, type Firestore } from 'firebase/firestore'
import { validId } from './schedule'
import type { LinkedScore } from './contracts'

export function scoreIds(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter(validId))]
}

export async function publishedMusic(db: Firestore, ids: string[]): Promise<LinkedScore[]> {
  if (!ids.length) return []
  const results = await getDocsFromServer(query(collection(db, 'scores'), where('published', '==', true),
    where('scoreId', 'in', ids), limit(10)))
  const titles = new Map(results.docs.map(row => [row.id, row.get('title')]))
  return ids.flatMap(id => titles.has(id) ? [{ id, title: titles.get(id) }] : [])
}
