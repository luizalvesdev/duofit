import { BLOCK_WEEKS, type ProtocolPhase } from '../lib/workout'

const signed = (n: number, unit: string) => `${n > 0 ? '+' : ''}${n} ${unit}`

function changes({ mains, others }: ProtocolPhase) {
  if (!mains) return 'Séries e repetições como estão nas fichas.'
  const reps = mains.repMin === mains.repMax ? mains.repMin : `${mains.repMin}-${mains.repMax}`
  const rest = [
    others.setsDelta && signed(others.setsDelta, Math.abs(others.setsDelta) === 1 ? 'série' : 'séries'),
    others.repsDelta && signed(others.repsDelta, Math.abs(others.repsDelta) === 1 ? 'repetição' : 'repetições'),
    others.restDelta && `${signed(others.restDelta, 's')} de descanso`,
  ].filter(Boolean)
  return `Principais: ${mains.sets}×${reps}, ${mains.restSeconds}s. Demais: ${rest.length ? rest.join(', ') : 'iguais à ficha'}.`
}

export function ProtocolPhases({ phases, current }: { phases: ProtocolPhase[]; current?: ProtocolPhase }) {
  return (
    <ol className="grid">
      {phases.map((phase, i) => (
        <li key={i} className={`grid gap-1 border-t border-zinc-900 py-3 text-sm ${current && current !== phase ? 'opacity-60' : ''}`}>
          <span className="flex items-baseline justify-between gap-3">
            <b className={current === phase ? 'text-lime-400' : ''}>{phase.name}</b>
            <span className="num shrink-0 text-xs text-zinc-500">semanas {i * BLOCK_WEEKS + 1}-{(i + 1) * BLOCK_WEEKS}</span>
          </span>
          <span className="text-zinc-400">{phase.focus}</span>
          <span className="num text-xs text-zinc-500">{changes(phase)}</span>
        </li>
      ))}
    </ol>
  )
}
