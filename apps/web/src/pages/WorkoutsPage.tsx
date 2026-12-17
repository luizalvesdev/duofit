import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router'
import { ProtocolPhases } from '../components/ProtocolPhases'
import { api } from '../lib/api'
import { db, recentSessions } from '../lib/db'
import { startSession } from '../lib/session'
import { refreshCache } from '../lib/sync'
import { nextTemplate, protocolStatus, weekdayLabels, weekRank, type Protocol, type Template } from '../lib/workout'

function ProtocolCard({ protocol, templates }: { protocol: Protocol; templates: Template[] }) {
  const status = protocolStatus(protocol, templates)

  async function end() {
    if (!confirm('Encerrar este protocolo? As fichas continuam, com as séries e repetições da primeira fase.')) return
    try {
      await api('/templates/protocol/end', { method: 'POST' })
      await refreshCache()
    } catch {
      alert('Não foi possível encerrar. Precisa de internet.')
    }
  }

  return (
    <section className="card grid gap-3 p-4">
      <div className="grid gap-1">
        <span className="label-caps">Protocolo</span>
        <h2 className="text-lg font-semibold">{protocol.name}</h2>
        {status && !status.finished && (
          <p className="text-sm text-zinc-400">
            Semana {status.week} de {protocol.weeks} · <b className="text-lime-400">{status.phase.name}</b>
            {status.deload && ' · semana leve, use cerca de 10% menos carga'}
          </p>
        )}
        {status?.finished && <p className="text-sm text-lime-400">Protocolo concluído. Hora de montar o próximo.</p>}
        {!status && <p className="text-sm text-zinc-400">As fichas deste protocolo foram excluídas.</p>}
      </div>
      <div className="h-2 rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-lime-400" style={{ width: `${status ? (status.finished ? 100 : ((status.week - 1) / protocol.weeks) * 100) : 0}%` }} />
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-zinc-300">Ver fases</summary>
        <ProtocolPhases phases={protocol.phases} current={status && !status.finished ? status.phase : undefined} />
        <p className="pb-3 text-xs leading-relaxed text-muted">
          Bateu o topo das repetições em todas as séries? Suba a carga no próximo treino: 2,5 kg no superior, 5 kg na perna.
        </p>
        <button onClick={end} className="text-sm text-red-400">Encerrar protocolo</button>
      </details>
      {status?.finished && <Link to="/ia/treino" className="flex h-12 items-center justify-center rounded-[14px] bg-lime-400 font-extrabold text-ink">Montar próximo protocolo</Link>}
    </section>
  )
}

export function WorkoutsPage() {
  const navigate = useNavigate()
  const templates = useLiveQuery(() => db.templates.toArray(), [], [])
  const exercises = useLiveQuery(() => db.exercises.toArray(), [], [])
  const active = useLiveQuery(() => db.active.get('active'), [])
  const protocol = useLiveQuery(() => db.protocol.toCollection().first(), [])
  const pending = useLiveQuery(() => db.outbox.count(), [], 0)
  const recent = useLiveQuery(recentSessions, [])
  const nextId = recent && nextTemplate(templates, recent, protocol)?.template.id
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

      {protocol && <ProtocolCard protocol={protocol} templates={templates} />}

      {sorted.map((template) => (
        <section key={template.id} className="grid gap-3 card p-4">
          <div className="flex items-start justify-between gap-3">
            <Link to={`/treinos/${template.id}/ver`} className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold">{template.name}</h2>
              <p className="text-sm text-zinc-500">
                {protocol && template.id in protocol.mains
                  ? 'Em rodízio no protocolo'
                  : template.weekdays.length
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
