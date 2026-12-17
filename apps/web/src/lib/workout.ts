export type Muscle =
  | 'chest' | 'back' | 'lower_back' | 'shoulders' | 'traps' | 'biceps' | 'triceps' | 'forearms'
  | 'quads' | 'hamstrings' | 'glutes' | 'adductors' | 'abductors' | 'calves' | 'abs'
export type Equipment = 'barbell' | 'dumbbell' | 'machine' | 'smith' | 'cable' | 'ez_bar' | 'bodyweight' | 'other'
export type SetType = 'normal' | 'warmup' | 'drop' | 'failure'
export type RecordKind = 'weight' | 'e1rm' | 'reps'

export type Exercise = {
  id: string
  name: string
  primaryMuscle: Muscle
  secondaryMuscles: Muscle[]
  equipment: Equipment
  imagePath: string | null
  ownerId: string | null
}

export type TemplateItem = {
  exerciseId: string
  targetSets: number
  repMin: number
  repMax: number
  restSeconds: number
  notes: string | null
}

export type Template = {
  id: string
  name: string
  weekdays: number[]
  items: TemplateItem[]
}

// An exercise swapped mid-workout: template item `index` went from one exercise to another.
export type TemplateSwap = { index: number; from: string; to: string }

// Safe to run twice and on a template edited since the workout started: an item only changes while it still holds `from`.
export function applySwaps<T extends { exerciseId: string }>(items: T[], swaps: TemplateSwap[]): T[] {
  const next = [...items]
  for (const { index, from, to } of swaps) {
    if (next[index]?.exerciseId === to) continue
    const target = next[index]?.exerciseId === from ? index : next.findIndex((item) => item.exerciseId === from)
    if (target >= 0) next[target] = { ...next[target], exerciseId: to }
  }
  return next
}

export type RecentSession = { id: string; templateId: string | null; startedAt: string }

// Monday-first position of a weekday (0 = Sunday), so a sequence follows the training week.
export const weekRank = (weekday: number) => (weekday + 6) % 7

// Next template in the weekly sequence after the last one done, however many days were skipped in between.
// `recent` is newest first. Weekdays only set the order; without history the next one on the calendar is suggested.
export function nextTemplate(templates: Template[], recent: RecentSession[], today = new Date().getDay()) {
  const byName = [...templates].sort((a, b) => a.name.localeCompare(b.name))
  const scheduled = byName
    .flatMap((template) => template.weekdays.map((day) => ({ template, rank: weekRank(day) })))
    .sort((a, b) => a.rank - b.rank)
  const slots = scheduled.length ? scheduled : byName.map((template) => ({ template, rank: 0 }))
  if (!slots.length) return null

  const idAt = (index: number) => slots[((index % slots.length) + slots.length) % slots.length].template.id
  // Sessions outside the sequence (loose workouts, deleted templates) don't move it.
  const done = recent.filter((s) => slots.some((slot) => slot.template.id === s.templateId))
  const last = done[0]
  if (!last) return { template: (slots.find((s) => s.rank >= weekRank(today)) ?? slots[0]).template, last: null }

  // A template can appear on several days: pick the slot whose preceding ones best match what was done before it.
  let current = 0
  let best = 0
  slots.forEach((_, index) => {
    let matches = 0
    while (matches < done.length && matches < slots.length && idAt(index - matches) === done[matches].templateId) matches++
    if (matches > best) [current, best] = [index, matches]
  })
  return {
    template: slots[(current + 1) % slots.length].template,
    last: { name: slots[current].template.name, startedAt: last.startedAt },
  }
}

export type Best = {
  exerciseId: string
  weight: number
  e1rm: number
  repsByWeight: Record<string, number>
}

export const muscleLabels: Record<Muscle, string> = {
  chest: 'Peito',
  back: 'Costas',
  lower_back: 'Lombar',
  shoulders: 'Ombros',
  traps: 'Trapézio',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  forearms: 'Antebraço',
  quads: 'Quadríceps',
  hamstrings: 'Posterior',
  glutes: 'Glúteos',
  adductors: 'Adutores',
  abductors: 'Abdutores',
  calves: 'Panturrilha',
  abs: 'Abdômen',
}

export const equipmentLabels: Record<Equipment, string> = {
  barbell: 'Barra',
  dumbbell: 'Halter',
  machine: 'Máquina',
  smith: 'Smith',
  cable: 'Polia',
  ez_bar: 'Barra W',
  bodyweight: 'Peso corporal',
  other: 'Outro',
}

export const setTypeInfo: Record<SetType, { short: string; label: string; className: string }> = {
  normal: { short: '', label: 'Normal', className: 'text-zinc-300' },
  warmup: { short: 'A', label: 'Aquecimento', className: 'text-amber-400' },
  drop: { short: 'D', label: 'Drop set', className: 'text-sky-400' },
  failure: { short: 'F', label: 'Até a falha', className: 'text-red-400' },
}

export const setTypeOrder: SetType[] = ['normal', 'warmup', 'drop', 'failure']

export const recordLabels: Record<RecordKind, string> = {
  weight: 'Maior carga',
  e1rm: '1RM estimado',
  reps: 'Mais repetições',
}

export const weekdayLabels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

const IMAGE_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/'
export const exerciseImage = (exercise: Pick<Exercise, 'imagePath'>) =>
  exercise.imagePath ? IMAGE_BASE + exercise.imagePath : null

export const estimateOneRepMax = (weightKg: number, reps: number) => weightKg * (1 + reps / 30)

export const countsForRecords = (type: SetType) => type === 'normal' || type === 'failure'

type SetLike = { setType: SetType; weightKg: number; reps: number }

// First time doing an exercise is never a PR: there is nothing to beat yet.
export function detectRecords(set: SetLike, best: Best | undefined): RecordKind[] {
  if (!best || !countsForRecords(set.setType) || set.reps <= 0) return []
  const kinds: RecordKind[] = []
  if (set.weightKg > best.weight) kinds.push('weight')
  if (estimateOneRepMax(set.weightKg, set.reps) > best.e1rm + 0.01) kinds.push('e1rm')
  const previousReps = best.repsByWeight[String(set.weightKg)]
  if (previousReps !== undefined && set.reps > previousReps) kinds.push('reps')
  return kinds
}

export function mergeBest(best: Best | undefined, exerciseId: string, set: SetLike): Best {
  const current = best ?? { exerciseId, weight: 0, e1rm: 0, repsByWeight: {} }
  if (!countsForRecords(set.setType) || set.reps <= 0) return current
  const key = String(set.weightKg)
  return {
    exerciseId,
    weight: Math.max(current.weight, set.weightKg),
    e1rm: Math.max(current.e1rm, estimateOneRepMax(set.weightKg, set.reps)),
    repsByWeight: { ...current.repsByWeight, [key]: Math.max(current.repsByWeight[key] ?? 0, set.reps) },
  }
}

export const formatKg = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ','))

export const formatDuration = (seconds: number) => {
  const m = Math.floor(seconds / 60)
  const s = Math.max(0, seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}
