import { and, count, eq, gte, inArray, isNull } from 'drizzle-orm'
import type { createDb } from '../db/client'
import { trainingProtocols, workoutSessions } from '../db/schema'

type Db = ReturnType<typeof createDb>

/** Every phase is one block: three weeks of work and a lighter fourth week. */
export const BLOCK_WEEKS = 4

/**
 * How a phase changes the templates, which hold the values of the first phase. The main lifts (the first
 * exercises of each template) get their own sets and reps; the others shift from what the template says.
 */
export type ProtocolPhase = {
  name: string
  focus: string
  mains: { sets: number; repMin: number; repMax: number; restSeconds: number } | null
  others: { setsDelta: number; repsDelta: number; restDelta: number }
}

/**
 * The user's running protocol, or null. Progress is counted in finished workouts, not calendar days, so a
 * skipped week does not skip a phase.
 */
export async function activeProtocol(db: Db, userId: string) {
  const [protocol] = await db
    .select()
    .from(trainingProtocols)
    .where(and(eq(trainingProtocols.userId, userId), isNull(trainingProtocols.endedAt)))
  if (!protocol) return null

  const [done] = await db
    .select({ n: count() })
    .from(workoutSessions)
    .where(
      and(
        eq(workoutSessions.userId, userId),
        gte(workoutSessions.startedAt, protocol.startedAt),
        inArray(workoutSessions.templateId, Object.keys(protocol.mains)),
      ),
    )
  const { id, name, weeks, sessionsPerWeek, phases, mains, startedAt } = protocol
  return { id, name, weeks, sessionsPerWeek, phases, mains, startedAt, sessionsDone: done.n }
}

export const endProtocol = (db: Db, userId: string) =>
  db
    .update(trainingProtocols)
    .set({ endedAt: new Date() })
    .where(and(eq(trainingProtocols.userId, userId), isNull(trainingProtocols.endedAt)))
