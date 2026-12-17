import Dexie, { type EntityTable } from 'dexie'
import type { Best, Exercise, Protocol, RecentSession, RecordKind, SetType, Template, TemplateSwap } from './workout'

export type ActiveSet = {
  id: string
  setType: SetType
  weightKg: number | null
  reps: number | null
  completedAt: string | null
  records: RecordKind[]
}

export type ActiveExercise = {
  exerciseId: string
  restSeconds: number
  repMin: number | null
  repMax: number | null
  // Index of the template item this block came from; lets a mid-workout swap be written back to the template.
  templateItem?: number
  // Exercise that template item had when the workout started.
  templateExerciseId?: string
  sets: ActiveSet[]
}

export type ActiveSession = {
  id: 'active'
  sessionId: string
  templateId: string | null
  name: string
  startedAt: string | null
  elapsedMs: number
  runningSince: number | null
  restEndsAt: number | null
  restTotalMs?: number
  // Last time the user touched the app during this workout; drives the "still training?" pause.
  lastActivityAt?: number
  // Clock was auto-paused for inactivity and the user hasn't answered yet.
  idlePrompt?: boolean
  exercises: ActiveExercise[]
}

export type LastPerformance = {
  exerciseId: string
  sets: { setType: SetType; weightKg: number; reps: number }[]
}

export type PendingSession = {
  id: string
  payload: unknown
  // Exercise swaps to write back to the template once the session is synced.
  templateSwaps?: { templateId: string; swaps: TemplateSwap[] }
  createdAt: number
}

export const db = new Dexie('duofit') as Dexie & {
  exercises: EntityTable<Exercise, 'id'>
  templates: EntityTable<Template, 'id'>
  bests: EntityTable<Best, 'exerciseId'>
  lastPerformance: EntityTable<LastPerformance, 'exerciseId'>
  active: EntityTable<ActiveSession, 'id'>
  outbox: EntityTable<PendingSession, 'id'>
  recentSessions: EntityTable<RecentSession, 'id'>
  // At most one row: the protocol in progress.
  protocol: EntityTable<Protocol, 'id'>
}

db.version(1).stores({
  exercises: 'id, name, primaryMuscle',
  templates: 'id',
  bests: 'exerciseId',
  lastPerformance: 'exerciseId',
  active: 'id',
  outbox: 'id, createdAt',
})

db.version(2).stores({}).upgrade((tx) =>
  tx.table('active').toCollection().modify((session) => {
    session.elapsedMs ??= 0
    session.runningSince ??= session.startedAt ? Date.parse(session.startedAt) : null
  }),
)

db.version(3).stores({ recentSessions: 'id, startedAt' })

db.version(4).stores({ protocol: 'id' })

export const recentSessions = () => db.recentSessions.orderBy('startedAt').reverse().toArray()
