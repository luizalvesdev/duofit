import { useState } from 'react'
import type { AiProfile, Answers } from '../lib/ai'
import { api } from '../lib/api'
import { foodLabel } from '../lib/diet'
import { useApi } from '../lib/useApi'
import { Field, Input } from './ui'

type Groups = { groups: { title: string; items: { key: string; label: string }[] }[] }
type Home = Pick<Answers, 'homeFoods' | 'homeFoodsExtra' | 'homeOnly'>

/** The "what I have at home" list. `save` runs before generating, so the draft always uses what is on screen. */
export function useHomeFoods(answers: Answers | undefined) {
  const [edited, setEdited] = useState<Home | null>(null)
  const value: Home = edited ?? { homeFoods: answers?.homeFoods, homeFoodsExtra: answers?.homeFoodsExtra, homeOnly: answers?.homeOnly }

  async function save() {
    if (!edited) return
    // Merged into the answers as they are on the server now, so a stale screen never undoes an allergy.
    const current = await api<AiProfile>('/ai/profile')
    await api('/ai/profile', { method: 'PUT', body: { answers: { ...current.answers, ...edited } } })
  }

  return { value, set: (patch: Home) => setEdited({ ...value, ...patch }), save }
}

const chip = (on: boolean) => `min-h-10 rounded-full border px-3.5 text-sm ${on ? 'border-lime-400 bg-lime-400/10 text-lime-300' : 'border-zinc-800 text-zinc-400'}`

export function HomeFoods({ home }: { home: ReturnType<typeof useHomeFoods> }) {
  const [open, setOpen] = useState(false)
  const list = useApi<Groups>(open ? '/ai/home-foods' : null)
  const selected = home.value.homeFoods ?? []
  const count = selected.length
  const filled = count > 0 || !!home.value.homeFoodsExtra?.trim()
  const toggle = (key: string) => home.set({ homeFoods: selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key] })

  return (
    <section className="card grid gap-4 p-4">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex items-center justify-between gap-3 text-left">
        <span className="grid gap-0.5">
          <span className="font-semibold">O que você tem em casa?</span>
          <span className="text-sm text-zinc-500">
            {filled ? `${count} ${count === 1 ? 'alimento marcado' : 'alimentos marcados'}${home.value.homeFoodsExtra?.trim() ? ' e outros' : ''}` : 'Marque e a dieta sai com a comida que você já tem.'}
          </span>
        </span>
        <span className="shrink-0 text-sm text-lime-400">{open ? 'Fechar' : filled ? 'Editar' : 'Marcar'}</span>
      </button>

      {open && (
        <>
          {list.error && <p className="text-sm text-amber-300">Sem conexão para carregar a lista.</p>}
          {!list.data && !list.error && <p className="text-sm text-zinc-500">Carregando…</p>}
          {list.data?.groups.map((g) => (
            <div key={g.title} className="grid gap-2">
              <span className="text-sm font-semibold text-zinc-400">{g.title}</span>
              <div className="flex flex-wrap gap-2">
                {g.items.map((item) => (
                  <button key={item.key} type="button" aria-pressed={selected.includes(item.key)} onClick={() => toggle(item.key)} className={chip(selected.includes(item.key))}>
                    {foodLabel(item.label)}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <Field label="Outros (separe por vírgula)">
            <Input value={home.value.homeFoodsExtra ?? ''} maxLength={300} onChange={(e) => home.set({ homeFoodsExtra: e.target.value })} placeholder="Ex.: grão-de-bico, pão de queijo" />
          </Field>
        </>
      )}

      {filled && (
        <div className="grid gap-2">
          <span className="text-sm font-semibold text-zinc-400">Como usar a lista</span>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={!home.value.homeOnly} onClick={() => home.set({ homeOnly: false })} className={chip(!home.value.homeOnly)}>Priorizar, posso comprar pouca coisa</button>
            <button type="button" aria-pressed={!!home.value.homeOnly} onClick={() => home.set({ homeOnly: true })} className={chip(!!home.value.homeOnly)}>Só o que tenho</button>
          </div>
        </div>
      )}
    </section>
  )
}

/** What the draft uses that is not on the person's list. */
export function ShoppingList({ meals }: { meals: { items: { foodName: string; toBuy?: boolean }[] }[] }) {
  const names = [...new Set(meals.flatMap((m) => m.items.filter((i) => i.toBuy).map((i) => foodLabel(i.foodName))))]
  if (!names.length) return null
  return (
    <section className="card grid gap-1 p-4">
      <span className="label-caps">Para comprar</span>
      <p className="text-sm text-zinc-300">{names.join(' · ')}</p>
    </section>
  )
}
