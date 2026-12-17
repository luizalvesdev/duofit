import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router'
import { db, recentSessions } from '../lib/db'
import { startSession } from '../lib/session'
import { nextTemplate, weekdayLabels, weekRank, type Template } from '../lib/workout'

export function WorkoutsPage() {
  const navigate = useNavigate()
  const templates = useLiveQuery(() => db.templates.toArray(), [], [])
  const exercises = useLiveQuery(() => db.exercises.toArray(), [], [])
  const active = useLiveQuery(() => db.active.get('active'), [])
  const pending = useLiveQuery(() => db.outbox.count(), [], 0)
  const recent = useLiveQuery(recentSessions, [])
  const nextId = recent && nextTemplate(templates, recent)?.template.id
  const names = new Map(exercises.map((e) => [e.id, e.name]))

  async function start(template: Template) {
    if (active && !confirm('Já existe um treino em andamento. Descartar e começar outro?')) return
    await startSession(template)
    navigate('/treino')
  }

  // Order by weekday, Monday first (Seg, Ter, Qua… Dom), so the list follows the training week. Changing a
  // ficha's day re-sorts it into place. Fichas without a fixed day sink to the end, then break ties by name.
  const firstRank = (weekdays: number[]) => (weekdays.length ? Math.min(...weekdays.map(weekRank)) : Infinity)
  const sorted = [...templates].sort(
    (a, b) => firstRank(a.weekdays) - firstRank(b.weekdays) || a.name.localeCompare(b.name),
  )

  return (
    <main className="mx-auto grid max-w-md gap-5 px-4 py-6 sm:px-6 lg:max-w-3xl lg:px-12 lg:py-10">
      <header className="flex items-center justify-between">
        <h1 className="num text-4xl leading-none font-bold uppercase lg:text-5xl">Treinos</h1>
        <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-sm">
          {templates.length > 0 && <Link to="/ia/treino/conversa" className="text-zinc-300">Questionar a IA</Link>}
          <Link to="/ia/treino" className="text-zinc-300">Montar com IA</Link>
          <Link to="/treinos/nova" className="text-lime-400">+ Nova ficha</Link>
        </div>
      </header>

      {pending > 0 && (
        <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
          {pending} treino(s) aguardando internet para sincronizar.
        </p>
      )}

      {active && (
        <Link to="/treino" className="rounded-2xl bg-lime-400 p-4 text-ink">
          <p className="text-sm font-medium opacity-70">Em andamento</p>
          <p className="text-lg font-bold">{active.name} — continuar</p>
        </Link>
      )}

      {sorted.map((template) => (
        <section key={template.id} className="grid gap-3 card p-4">
          <div className="flex items-start justify-between gap-3">
            <Link to={`/treinos/${template.id}/ver`} className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold">{template.name}</h2>
              <p className="text-sm text-zinc-500">
                {template.weekdays.length
                  ? template.weekdays.map((d) => weekdayLabels[d]).join(' · ')
                  : 'Sem dia fixo'}
                {template.id === nextId && <span className="ml-2 text-lime-400">próximo</span>}
              </p>
            </Link>
            <Link to={`/treinos/${template.id}`} className="text-sm text-zinc-400">Editar</Link>
          </div>
          <Link to={`/treinos/${template.id}/ver`} className="text-sm text-zinc-400">
            {template.items.map((item) => names.get(item.exerciseId) ?? '…').join(', ')}
          </Link>
          <button onClick={() => start(template)} className="rounded-xl bg-zinc-800 py-3 font-semibold text-lime-400">
            Começar
          </button>
        </section>
      ))}

      {templates.length === 0 && (
        <p className="py-6 text-center text-zinc-500">Nenhuma ficha ainda. Crie a primeira para começar a treinar.</p>
      )}
    </main>
  )
}
