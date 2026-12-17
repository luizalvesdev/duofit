import { and, count, eq, isNull, notInArray, or, inArray } from 'drizzle-orm'
import { z } from 'zod'
import type { createDb } from '../../db/client'
import { exercises, trainingProtocols } from '../../db/schema'
import { BLOCK_WEEKS, type ProtocolPhase } from '../protocol'
import { currentGoal, exerciseBests } from '../stats'
import { AiError } from './errors'
import { playsSport, type Answers } from './questionnaire'

type Db = ReturnType<typeof createDb>

const DEFAULT_WEEKS = 12
const MAX_FOCUS = 5

/** Fields the workout draft cannot be generated without. */
export function missingWorkoutAnswers(a: Answers) {
  const missing: string[] = []
  if (!a.experience) missing.push('experience')
  if (!a.daysPerWeek) missing.push('daysPerWeek')
  if (!a.minutesPerSession) missing.push('minutesPerSession')
  if (!a.equipment?.length) missing.push('equipment')
  return missing
}

/**
 * Exercises the user can use (system + own), filtered by their equipment and without injured regions.
 * The model sees short numeric ids (`n`) instead of UUIDs: fewer tokens, nothing to mistype, and every
 * answer is mapped back through this list, so it can only pick exercises that really exist.
 */
export async function workoutDraftContext(db: Db, userId: string, answers: Answers) {
  const injured = answers.injuryRegions ?? []
  const catalog = await db
    .select({ id: exercises.id, name: exercises.name, muscle: exercises.primaryMuscle, equipment: exercises.equipment })
    .from(exercises)
    .where(
      and(
        or(isNull(exercises.ownerId), eq(exercises.ownerId, userId)),
        inArray(exercises.equipment, answers.equipment ?? []),
        injured.length ? notInArray(exercises.primaryMuscle, injured) : undefined,
      ),
    )
    .orderBy(exercises.primaryMuscle, exercises.name)

  const byN = new Map(catalog.map((e, i) => [i + 1, e]))
  const nOf = new Map(catalog.map((e, i) => [e.id, i + 1]))

  const [bests, goal, [previous]] = await Promise.all([
    exerciseBests(db, userId),
    currentGoal(db, userId),
    db.select({ n: count() }).from(trainingProtocols).where(eq(trainingProtocols.userId, userId)),
  ])
  // Marking almost everything as a focus is the same as having none.
  const focus = answers.focusMuscles ?? []
  const knownBests = bests
    .filter((b) => nOf.has(b.exerciseId))
    .slice(0, 30)
    .map((b) => ({ n: nOf.get(b.exerciseId)!, maxKg: b.maxWeight, e1rmKg: b.bestE1rm }))

  const input = {
    level: answers.experience,
    daysPerWeek: answers.daysPerWeek,
    sport: playsSport(answers) ? { name: answers.sport, sessionsPerWeek: answers.sportFrequency ?? '1-2', timing: answers.sportTiming ?? null } : null,
    trainingFocus: answers.trainingFocus ?? null,
    protocolWeeks: answers.protocolWeeks ?? DEFAULT_WEEKS,
    phaseCount: (answers.protocolWeeks ?? DEFAULT_WEEKS) / BLOCK_WEEKS,
    previousProtocols: previous.n,
    minutesPerSession: answers.minutesPerSession,
    cardio: answers.cardio ?? null,
    objective: goal?.objective ?? null,
    focusMuscles: focus.length > MAX_FOCUS ? [] : focus,
    injuredRegions: injured,
    injuryNotes: answers.injuryNotes ?? '',
    equipment: answers.equipment,
    catalog: catalog.map((e, i) => ({ n: i + 1, name: e.name, muscle: e.muscle, equipment: e.equipment })),
    currentBests: knownBests,
  }

  return { input, byN, enough: catalog.length >= 8 }
}

export const workoutDraftModelSchema = z.object({
  rationale: z.string().max(600),
  split: z.string().max(80),
  templates: z
    .array(
      z.object({
        name: z.string().max(60),
        weekdays: z.array(z.number().int()).max(7),
        mains: z.number().int(),
        exercises: z
          .array(
            z.object({
              n: z.number().int(),
              sets: z.number().int(),
              repMin: z.number().int(),
              repMax: z.number().int(),
              restSeconds: z.number().int(),
              notes: z.string().max(200).nullable(),
            }),
          )
          .max(14),
      }),
    )
    .max(6),
  protocol: z.object({
    name: z.string().max(80),
    phases: z
      .array(
        z.object({
          name: z.string().max(40),
          focus: z.string().max(250),
          mains: z.object({ sets: z.number().int(), repMin: z.number().int(), repMax: z.number().int(), restSeconds: z.number().int() }),
          others: z.object({ setsDelta: z.number().int(), repsDelta: z.number().int(), restDelta: z.number().int() }),
        }),
      )
      .min(1)
      .max(6),
  }),
})

type ModelDraft = z.infer<typeof workoutDraftModelSchema>

export type WorkoutDraft = {
  rationale: string
  split: string
  templates: {
    name: string
    weekdays: number[]
    /** How many of the first items are main lifts. */
    mains: number
    items: {
      exerciseId: string
      exerciseName: string
      muscle: string
      targetSets: number
      repMin: number
      repMax: number
      restSeconds: number
      notes: string | null
    }[]
  }[]
  protocol: { name: string; weeks: number; sessionsPerWeek: number; phases: ProtocolPhase[] }
  discarded: number
}

// Monday first, Sunday last: free days are handed out in this order.
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

/**
 * Gives every unlocked template without a weekday one fixed day, in place. It takes a free day while the week
 * still has room for `daysPerWeek` training days, otherwise one day from the template with the most days.
 * Locked templates (ones the user already has and the change does not touch) keep their days.
 */
export function fillMissingDays(templates: { weekdays: number[]; locked?: boolean }[], daysPerWeek: number) {
  const used = new Set(templates.flatMap((t) => t.weekdays))
  for (const t of templates) {
    if (t.locked || t.weekdays.length) continue
    const free = DAY_ORDER.find((d) => !used.has(d))
    if (free !== undefined && used.size < daysPerWeek) {
      t.weekdays = [free]
      used.add(free)
      continue
    }
    const donor = templates
      .filter((o) => !o.locked && o.weekdays.length > 1)
      .sort((a, b) => b.weekdays.length - a.weekdays.length)[0]
    if (donor) t.weekdays = [donor.weekdays.pop()!]
  }
}

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(Math.round(n), min), max)

type DraftItem = WorkoutDraft['templates'][number]['items'][number]
type CatalogEntry = { id: string; name: string; muscle: string }

/** Maps numbered exercises to real ones with the template editor's limits. Unknown and repeated numbers are dropped. */
export function mapItems(byN: Map<number, CatalogEntry>, exercises: ModelDraft['templates'][number]['exercises']) {
  const seen = new Set<number>()
  const items: DraftItem[] = []
  for (const e of exercises) {
    const ex = byN.get(e.n)
    if (!ex || seen.has(e.n)) continue
    seen.add(e.n)
    const repMin = clamp(e.repMin, 1, 100)
    items.push({
      exerciseId: ex.id,
      exerciseName: ex.name,
      muscle: ex.muscle,
      targetSets: clamp(e.sets, 1, 10),
      repMin,
      repMax: Math.max(repMin, clamp(e.repMax, 1, 100)),
      restSeconds: clamp(e.restSeconds, 0, 600),
      notes: e.notes?.trim() || null,
    })
  }
  return items
}

// Training days by how many there are, spread so a short week rests between workouts. Always Monday first.
const SPREAD: Record<number, number[]> = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5] }

// A short base repeated in rotation. One different template per day is too much variation to progress on.
const MAX_TEMPLATES = 4

/** Turns the model's phases into exactly one per block. The first is the templates as written. */
function buildPhases(phases: ModelDraft['protocol']['phases'], count: number): ProtocolPhase[] {
  return Array.from({ length: count }, (_, i) => {
    const p = phases[Math.min(i, phases.length - 1)]
    const base = { name: p.name.trim() || `Fase ${i + 1}`, focus: p.focus.trim() }
    if (i === 0) return { ...base, mains: null, others: { setsDelta: 0, repsDelta: 0, restDelta: 0 } }
    const repMin = clamp(p.mains.repMin, 1, 20)
    return {
      ...base,
      mains: {
        sets: clamp(p.mains.sets, 2, 6),
        repMin,
        repMax: Math.max(repMin, clamp(p.mains.repMax, 1, 25)),
        restSeconds: clamp(p.mains.restSeconds, 60, 300),
      },
      others: {
        setsDelta: clamp(p.others.setsDelta, -2, 1),
        repsDelta: clamp(p.others.repsDelta, -4, 6),
        restDelta: clamp(p.others.restDelta, -60, 60),
      },
    }
  })
}

/**
 * Maps the model's numeric ids back to real exercises and enforces the same limits as the template editor.
 * The templates rotate over the person's training days (ABC on 6 days: A Mon/Thu, B Tue/Fri, C Wed/Sat).
 * The model's own weekday guesses are ignored so the sequence is always predictable.
 */
export function buildWorkoutDraft(
  ctx: Awaited<ReturnType<typeof workoutDraftContext>>,
  model: ModelDraft,
  daysPerWeek: number,
): WorkoutDraft {
  const proposed = model.templates.reduce((s, t) => s + t.exercises.length, 0)
  const templates: WorkoutDraft['templates'] = model.templates
    .map((t, i) => {
      const items = mapItems(ctx.byN, t.exercises)
      return { name: t.name.trim() || `Treino ${i + 1}`, weekdays: [] as number[], mains: clamp(t.mains, 0, Math.min(3, items.length)), items }
    })
    .filter((t) => t.items.length > 0)
    .slice(0, Math.min(daysPerWeek, MAX_TEMPLATES))

  if (templates.length === 0) throw new AiError('ai_invalid_output', 502, 'The draft had no usable exercises')
  const days = SPREAD[daysPerWeek] ?? DAY_ORDER.slice(0, daysPerWeek)
  days.forEach((day, i) => templates[i % templates.length].weekdays.push(day))

  const kept = templates.reduce((s, t) => s + t.items.length, 0)
  const { protocolWeeks: weeks, phaseCount } = ctx.input
  const protocol = {
    name: model.protocol.name.trim() || `Protocolo de ${weeks} semanas`,
    weeks,
    sessionsPerWeek: daysPerWeek,
    phases: buildPhases(model.protocol.phases, phaseCount),
  }
  return { rationale: model.rationale, split: model.split, templates, protocol, discarded: proposed - kept }
}
