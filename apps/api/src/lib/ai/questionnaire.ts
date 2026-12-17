import { z } from 'zod'

const muscles = [
  'chest', 'back', 'lower_back', 'shoulders', 'traps', 'biceps', 'triceps', 'forearms',
  'quads', 'hamstrings', 'glutes', 'adductors', 'abductors', 'calves', 'abs',
] as const

const equipment = ['barbell', 'dumbbell', 'machine', 'smith', 'cable', 'ez_bar', 'bodyweight', 'other'] as const

const periods = ['morning', 'afternoon', 'evening', 'varies'] as const

/**
 * Questionnaire stored in `ai_profiles.answers`. Sex, birth date, height, activity and objective
 * already live in `profiles` / `goals`, so they are not asked again.
 */
export const answersSchema = z
  .object({
    experience: z.enum(['beginner', 'intermediate', 'advanced']),
    daysPerWeek: z.number().int().min(2).max(6),
    minutesPerSession: z.number().int().min(20).max(180),
    equipment: z.array(z.enum(equipment)).max(equipment.length),
    injuryRegions: z.array(z.enum(muscles)).max(muscles.length),
    injuryNotes: z.string().max(500),
    focusMuscles: z.array(z.enum(muscles)).max(muscles.length),
    cardio: z.enum(['none', 'some', 'lots']),
    sport: z.enum(['none', 'jiu_jitsu', 'other_fight', 'running', 'team_sport', 'other']),
    sportFrequency: z.enum(['1-2', '3-4', '5+']),
    sportTiming: z.enum(['same_day_apart', 'same_day_close', 'other_days']),
    sportPeriod: z.enum(periods),
    liftingPeriod: z.enum(periods),
    trainingFocus: z.enum(['muscle', 'performance', 'both']),
    protocolWeeks: z.union([z.literal(8), z.literal(12), z.literal(16)]),
    mealsPerDay: z.number().int().min(2).max(8),
    dietRestrictions: z.array(z.enum(['vegetarian', 'vegan', 'lactose_free', 'gluten_free'])).max(4),
    allergies: z.string().max(300),
    dislikedFoods: z.string().max(300),
    foodPreferences: z.string().max(300),
    supplements: z.string().max(300),
    // Foods the person has at home: staple keys (lib/ai/homeFoods.ts) or their own foods, plus free text.
    homeFoods: z.array(z.string().max(50)).max(150),
    homeFoodsExtra: z.string().max(300),
    homeOnly: z.boolean(),
    budget: z.enum(['low', 'medium', 'high']),
    screening: z.object({
      pregnantOrNursing: z.boolean(),
      eatingDisorderHistory: z.boolean(),
      relevantMedicalCondition: z.boolean(),
      relevantMedication: z.boolean(),
    }),
  })
  .partial()

export type Answers = z.infer<typeof answersSchema>

export const playsSport = (a: Answers) => !!a.sport && a.sport !== 'none'
