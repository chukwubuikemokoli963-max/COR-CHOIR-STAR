import { expect, it } from 'vitest'
import { inboxItems } from './notifications'
import type { Update } from './contracts'

const entry: Update = { sourceId: 'choir', title: 'Practice', topic: 'rehearsals', time: 1000 }

it('deduplicates repeat deliveries and keeps different sources distinct', () => {
  const items = inboxItems([entry, entry, { ...entry, topic: 'events' }])
  expect(items.map(item => item.id)).toEqual(['rehearsals:1000:choir', 'events:1000:choir'])
})

it('keeps the same receipt for title changes and replaces it for a rescheduled date', () => {
  const changed = { ...entry, title: 'Full practice' }
  expect(inboxItems([changed])[0]?.id).toBe(inboxItems([entry])[0]?.id)
  expect(inboxItems([entry, { ...changed, time: 2000 }])).toMatchObject([{ id: 'rehearsals:2000:choir' }])
})
