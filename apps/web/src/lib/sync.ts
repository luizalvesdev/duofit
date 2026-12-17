import { api, ApiError } from './api'
import { db, type LastPerformance, type PendingSession } from './db'
import { applySwaps, type Best, type Exercise, type Protocol, type RecentSession, type SetType, type Template } from './workout'

type HistoryResponse = {
  sessions: RecentSession[]
  sets: {
    sessionId: string
    exerciseId: string
    setPosition: number
    setType: SetType
    weightKg: number
    reps: number
  }[]
  records: Best[]
}

// Applies the swaps to the server's current template, so edits made in the meantime are kept.
async function pushTemplateSwaps({ templateId, swaps }: NonNullable<PendingSession['templateSwaps']>) {
  const { templates } = await api<{ templates: Template[] }>('/templates')
  const template = templates.find((t) => t.id === templateId)
  if (!template) return
  const items = applySwaps(template.items, swaps).map(({ exerciseId, targetSets, repMin, repMax, restSeconds, notes }) => ({
    exerciseId, targetSets, repMin, repMax, restSeconds, notes,
  }))
  if (items.every((item, i) => item.exerciseId === template.items[i].exerciseId)) return
  try {
    await api(`/templates/${templateId}`, { method: 'PUT', body: { name: template.name, weekdays: template.weekdays, items } })
  } catch (error) {
    // Template or exercise no longer exists: retrying can't succeed and would block the whole outbox.
    if (error instanceof ApiError && (error.status === 400 || error.status === 404)) return
    throw error
  }
}

let flushing: Promise<void> | null = null

export function flushOutbox() {
  flushing ??= (async () => {
    try {
      const pending = await db.outbox.orderBy('createdAt').toArray()
      for (const item of pending) {
        await api(`/sessions/${item.id}`, { method: 'PUT', body: item.payload })
        if (item.templateSwaps) await pushTemplateSwaps(item.templateSwaps)
        await db.outbox.delete(item.id)
      }
    } finally {
      flushing = null
    }
  })()
  return flushing
}

function lastPerformanceFrom(history: HistoryResponse): LastPerformance[] {
  const sessionOrder = new Map(history.sessions.map((s, index) => [s.id, index]))
  const latest = new Map<string, string>()
  for (const set of history.sets) {
    const current = latest.get(set.exerciseId)
    if (!current || sessionOrder.get(set.sessionId)! < sessionOrder.get(current)!) latest.set(set.exerciseId, set.sessionId)
  }

  return [...latest].map(([exerciseId, sessionId]) => ({
    exerciseId,
    sets: history.sets
      .filter((s) => s.exerciseId === exerciseId && s.sessionId === sessionId)
      .sort((a, b) => a.setPosition - b.setPosition)
      .map(({ setType, weightKg, reps }) => ({ setType, weightKg, reps })),
  }))
}

export const countsForProtocol = (protocol: Protocol, session: RecentSession) =>
  !!session.templateId && session.templateId in protocol.mains && Date.parse(session.startedAt) >= Date.parse(protocol.startedAt)

// Pull server state into IndexedDB so a workout can run with no connection.
export async function refreshCache() {
  await flushOutbox()
  const [{ exercises }, { templates, protocol }, history] = await Promise.all([
    api<{ exercises: Exercise[] }>('/exercises'),
    api<{ templates: Template[]; protocol?: Protocol | null }>('/templates'),
    api<HistoryResponse>('/sessions/history'),
  ])

  await db.transaction('rw', [db.exercises, db.templates, db.bests, db.lastPerformance, db.recentSessions, db.protocol, db.outbox], async () => {
    await Promise.all([db.exercises.clear(), db.templates.clear(), db.bests.clear(), db.lastPerformance.clear(), db.recentSessions.clear(), db.protocol.clear()])
    await db.exercises.bulkPut(exercises)
    // A workout finished while this was loading is still unknown to the server: keep it and its swaps.
    const unsynced = await db.outbox.toArray()
    const pending = unsynced.flatMap((item) => item.templateSwaps ?? [])
    const toRecent = ({ id, templateId, startedAt }: RecentSession) => ({ id, templateId, startedAt })
    await db.recentSessions.bulkPut([...history.sessions, ...unsynced.map((item) => item.payload as RecentSession)].map(toRecent))
    await db.templates.bulkPut(
      templates.map((t) => ({ ...t, items: applySwaps(t.items, pending.filter((p) => p.templateId === t.id).flatMap((p) => p.swaps)) })),
    )
    if (protocol) {
      const extra = unsynced.filter((item) => countsForProtocol(protocol, item.payload as RecentSession)).length
      await db.protocol.put({ ...protocol, sessionsDone: protocol.sessionsDone + extra })
    }
    await db.bests.bulkPut(history.records)
    await db.lastPerformance.bulkPut(lastPerformanceFrom(history))
  })
}

export function startBackgroundSync() {
  const run = () => refreshCache().catch(() => {})
  run()
  window.addEventListener('online', run)
  return () => window.removeEventListener('online', run)
}
