import { useEffect, useRef, useState, type RefObject } from 'react'
import { aiErrorMessage } from '../lib/ai'
import { api, ApiError } from '../lib/api'
import { useBackClose } from '../lib/backStack'
import { barcodeDetector, isValidBarcode, readBarcode } from '../lib/barcode'
import { useDismiss } from '../lib/useDismiss'
import { foodLabel, forGrams, round, type Food } from '../lib/diet'
import { looksWrong, lookupBarcode, readLabel, type Macro, type ProductData } from '../lib/product'
import { NumericInput } from './NumericInput'
import { Button, ErrorText, Field, Input } from './ui'

type Prefill = ProductData & { from: 'barcode' | 'label' }

function MacroLine({ food, grams }: { food: Food; grams: number }) {
  const m = forGrams(food, grams)
  return (
    <p className="text-sm text-zinc-400">
      <b className="text-zinc-100">{round(m.kcal)} kcal</b> · P {round(m.protein)}g · C {round(m.carbs)}g · G {round(m.fat)}g
    </p>
  )
}

const SCAN_INTERVAL = 150

export function Scanner({ onCode, onCancel }: { onCode: (code: string) => void; onCancel: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const photoRef = useRef<HTMLInputElement>(null)
  const onCodeRef = useRef(onCode)
  const [cameraError, setCameraError] = useState(false)
  const [error, setError] = useState('')
  const [typed, setTyped] = useState('')
  const [reading, setReading] = useState(false)

  useEffect(() => {
    onCodeRef.current = onCode
  }, [onCode])

  useEffect(() => {
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false

    const tick = async () => {
      const video = videoRef.current
      if (stopped || !video) return
      const code = video.readyState >= 2 ? await readBarcode(video).catch(() => null) : null
      if (stopped) return
      if (code) {
        stopped = true
        navigator.vibrate?.(60)
        return onCodeRef.current(code)
      }
      timer = setTimeout(tick, SCAN_INTERVAL)
    }

    const start = async () => {
      try {
        await barcodeDetector()
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        })
        const video = videoRef.current
        // Closed while the permission prompt was open.
        if (stopped || !video) return stream.getTracks().forEach((t) => t.stop())
        video.srcObject = stream
        await video.play()
        tick()
      } catch {
        if (!stopped) setCameraError(true)
      }
    }
    start()

    return () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  async function fromPhoto(file: File) {
    setReading(true)
    setError('')
    const code = await readBarcode(file).catch(() => null)
    setReading(false)
    if (code) return onCode(code)
    setError('Não achei um código de barras nessa foto. Chegue mais perto e evite reflexo, ou digite os números.')
  }

  function submitTyped() {
    if (!isValidBarcode(typed)) return setError('Número inválido. Confira os dígitos embaixo das barras.')
    onCode(typed)
  }

  return (
    <div className="grid gap-4 p-4">
      <button onClick={onCancel} className="justify-self-start text-zinc-400">Voltar</button>
      <h2 className="text-lg font-semibold">Código de barras do produto</h2>
      {cameraError ? (
        <p className="text-sm text-amber-300">Não deu para abrir a câmera aqui. Tire uma foto do código ou digite os números.</p>
      ) : (
        <>
          <div className="relative">
            <video ref={videoRef} className="aspect-4/3 w-full rounded-xl bg-black object-cover" muted playsInline />
            <div className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-lg border-2 border-lime-400/80" />
          </div>
          <p className="text-sm text-zinc-500">Centralize as barras da embalagem. A leitura é automática.</p>
        </>
      )}
      <Button onClick={() => photoRef.current?.click()} disabled={reading}>{reading ? 'Lendo a foto…' : 'Tirar foto do código'}</Button>
      <PhotoInput inputRef={photoRef} onPhoto={fromPhoto} />
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          submitTyped()
        }}
      >
        <Input
          inputMode="numeric"
          aria-label="Números do código de barras"
          placeholder="Ou digite os números"
          maxLength={14}
          value={typed}
          onChange={(e) => setTyped(e.target.value.replace(/\D/g, ''))}
        />
        <button className="shrink-0 rounded-lg border border-zinc-700 px-4 text-sm text-lime-400">Buscar</button>
      </form>
      <ErrorText>{error}</ErrorText>
    </div>
  )
}

/** Hidden input that opens the camera (or gallery) and hands over one photo. */
export function PhotoInput({ inputRef, onPhoto }: { inputRef: RefObject<HTMLInputElement | null>; onPhoto: (file: File) => void }) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      capture="environment"
      className="hidden"
      onChange={(e) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (file) onPhoto(file)
      }}
    />
  )
}

function CreateFood({
  initialName,
  prefill,
  barcode,
  onCreated,
  onCancel,
}: {
  initialName: string
  prefill?: Prefill | null
  barcode?: string | null
  onCreated: (food: Food) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(prefill?.name || initialName)
  const [portion, setPortion] = useState<number | null>(prefill ? 100 : null)
  const [values, setValues] = useState<Record<Macro, number | null>>(
    prefill ? { kcal: prefill.kcal, protein: prefill.protein, carbs: prefill.carbs, fat: prefill.fat } : { kcal: null, protein: null, carbs: null, fat: null },
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function save() {
    if (name.trim().length < 2 || !portion || Object.values(values).some((v) => v === null)) {
      return setError('Preencha nome, porção e os 4 valores do rótulo.')
    }
    const per100 = (v: number) => Math.round((v / portion) * 1000) / 10
    setSaving(true)
    try {
      const { food } = await api<{ food: Food }>('/diet/foods', {
        method: 'POST',
        body: {
          name,
          kcal: per100(values.kcal!),
          protein: per100(values.protein!),
          carbs: per100(values.carbs!),
          fat: per100(values.fat!),
          servingName: `1 porção (${prefill?.servingGrams || portion}g)`,
          servingGrams: prefill?.servingGrams || portion,
          barcode: barcode ?? null,
        },
      })
      onCreated(food)
    } catch {
      setError('Não foi possível salvar. Confira os valores.')
      setSaving(false)
    }
  }

  return (
    <div className="grid gap-4 p-4">
      <h2 className="text-lg font-semibold">Novo alimento</h2>
      <p className="text-sm text-zinc-500">
        {prefill
          ? `Valores por 100 g ${prefill.from === 'label' ? 'lidos da foto' : 'vindos do código de barras'}. Confira com a embalagem antes de salvar.`
          : 'Copie da tabela nutricional da embalagem.'}
      </p>
      {prefill && Object.values(values).some((v) => v === null) && (
        <p className="text-sm text-amber-300">Faltou algum valor. Complete os campos vazios com a embalagem.</p>
      )}
      <Field label="Nome">
        <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
      </Field>
      <Field label={prefill ? 'Porção dos valores abaixo (g)' : 'Porção do rótulo (g ou ml)'}>
        <NumericInput decimal value={portion} onCommit={setPortion} placeholder="30" />
      </Field>
      <div className="grid grid-cols-4 gap-2">
        {([['kcal', 'Kcal'], ['protein', 'Prot.'], ['carbs', 'Carbo'], ['fat', 'Gord.']] as const).map(([key, label]) => (
          <label key={key} className="grid gap-1 text-center">
            <span className="text-xs text-zinc-500">{label}</span>
            <NumericInput decimal value={values[key]} onCommit={(v) => setValues((prev) => ({ ...prev, [key]: v }))} />
          </label>
        ))}
      </div>
      {looksWrong(values) && <p className="text-sm text-amber-300">As calorias não batem com proteína, carboidrato e gordura. Confira os números.</p>}
      <ErrorText>{error}</ErrorText>
      <Button onClick={save} disabled={saving}>{saving ? 'Salvando…' : 'Salvar alimento'}</Button>
      <button onClick={onCancel} className="text-sm text-zinc-500">Cancelar</button>
    </div>
  )
}

export function FoodSearch({ title, onAdd, onClose }: { title: string; onAdd: (food: Food, grams: number) => Promise<void> | void; onClose: () => void }) {
  const { closing, dismiss } = useDismiss()
  useBackClose(() => (scanning ? setScanning(false) : missing ? closeMissing() : selected ? setSelected(null) : creating ? closeCreate() : dismiss(onClose)))
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Food[] | null>(null)
  const [recent, setRecent] = useState<Food[]>([])
  const [selected, setSelected] = useState<Food | null>(null)
  const [grams, setGrams] = useState<number | null>(100)
  const [creating, setCreating] = useState(false)
  const [prefill, setPrefill] = useState<Prefill | null>(null)
  const [scanning, setScanning] = useState(false)
  const [notice, setNotice] = useState('')
  // Barcode that led here, kept so the food saved by photo or by hand is found by the next scan.
  const [barcode, setBarcode] = useState<string | null>(null)
  const [missing, setMissing] = useState<'not_found' | 'failed' | null>(null)
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState(false)
  const labelRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    api<{ foods: Food[] }>('/diet/foods/recent').then((r) => setRecent(r.foods)).catch(() => {})
  }, [])

  useEffect(() => {
    if (query.trim().length < 2) return setResults(null)
    const timer = setTimeout(() => {
      api<{ foods: Food[] }>(`/diet/foods?q=${encodeURIComponent(query)}`).then((r) => setResults(r.foods)).catch(() => setResults([]))
    }, 250)
    return () => clearTimeout(timer)
  }, [query])

  const pick = (food: Food) => {
    setSelected(food)
    setGrams(food.lastGrams ?? food.servingGrams ?? 100)
  }

  function closeMissing() {
    setMissing(null)
    setBarcode(null)
    setNotice('')
  }

  function closeCreate() {
    setCreating(false)
    setPrefill(null)
    setBarcode(null)
  }

  async function onCode(code: string) {
    setScanning(false)
    setMissing(null)
    setBarcode(code)
    setBusy(true)
    setNotice('Buscando produto…')
    try {
      const found = await lookupBarcode(code)
      setNotice('')
      if (found.saved) {
        setBarcode(null)
        pick(found)
      } else {
        setPrefill({ ...found, from: 'barcode' })
        setCreating(true)
      }
    } catch (e) {
      setNotice('')
      setMissing(e instanceof ApiError && (e.code === 'not_found' || e.code === 'no_nutrition') ? 'not_found' : 'failed')
    } finally {
      setBusy(false)
    }
  }

  // Reads a nutrition-table photo with the AI and opens the create form prefilled (per-100g values).
  async function onLabelPhoto(file: File) {
    setBusy(true)
    setNotice('Lendo a tabela nutricional…')
    try {
      const data = await readLabel(file)
      if (!data) return setNotice('Não achei a tabela nutricional nessa foto. Chegue mais perto e evite reflexo.')
      setPrefill({ ...data, name: data.name || query, from: 'label' })
      setNotice('')
      setMissing(null)
      setCreating(true)
    } catch (e) {
      setNotice(e instanceof ApiError ? aiErrorMessage(e) : 'Não deu para ler a tabela. Confira a internet e tente de novo.')
    } finally {
      setBusy(false)
    }
  }

  async function confirm() {
    if (!selected || !grams) return
    setAdding(true)
    await onAdd(selected, grams)
    setAdding(false)
  }

  const list = results ?? recent

  return (
    <div data-closing={closing || undefined} className="anim-sheet fixed inset-0 z-50 flex flex-col overflow-y-auto bg-zinc-950 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <PhotoInput inputRef={labelRef} onPhoto={onLabelPhoto} />
      {scanning ? (
        <Scanner onCancel={() => setScanning(false)} onCode={onCode} />
      ) : missing ? (
        <div className="grid gap-4 p-4">
          <button onClick={closeMissing} className="justify-self-start text-zinc-400">Voltar</button>
          <h2 className="text-lg font-semibold">{missing === 'not_found' ? 'Produto não encontrado' : 'Não deu para buscar o produto'}</h2>
          <p className="text-sm text-zinc-400">
            {missing === 'not_found'
              ? 'Fotografe a tabela nutricional da embalagem e o app preenche os valores. Da próxima vez, o código já abre este produto.'
              : 'A busca falhou. Tente de novo ou use a tabela nutricional da embalagem.'}
          </p>
          {missing === 'failed' && <Button onClick={() => barcode && onCode(barcode)} disabled={busy}>Tentar de novo</Button>}
          <Button onClick={() => labelRef.current?.click()} disabled={busy}>{busy ? 'Lendo…' : 'Fotografar tabela nutricional'}</Button>
          <button
            onClick={() => { setMissing(null); setNotice(''); setPrefill(null); setCreating(true) }}
            disabled={busy}
            className="py-2 text-sm text-lime-400"
          >
            Digitar os valores
          </button>
          {notice && <p className="text-sm text-amber-300">{notice}</p>}
        </div>
      ) : creating ? (
        <CreateFood
          initialName={query}
          prefill={prefill}
          barcode={barcode}
          onCancel={closeCreate}
          onCreated={(food) => { closeCreate(); pick(food) }}
        />
      ) : selected ? (
        <div className="grid gap-4 p-4">
          <button onClick={() => setSelected(null)} className="justify-self-start text-zinc-400">Voltar</button>
          <h2 className="text-lg font-semibold">{foodLabel(selected.name)}</h2>
          <Field label="Quantidade (g)">
            <NumericInput decimal value={grams} onCommit={setGrams} />
          </Field>
          <div className="flex flex-wrap gap-2">
            {[...(selected.servingGrams ? [selected.servingGrams] : []), 50, 100, 150, 200].map((g) => (
              <button key={g} onClick={() => setGrams(g)} className="rounded-full border border-zinc-700 px-3 py-1 text-sm text-zinc-300">
                {g === selected.servingGrams ? selected.servingName : `${g}g`}
              </button>
            ))}
          </div>
          {grams ? <MacroLine food={selected} grams={grams} /> : null}
          <Button onClick={confirm} disabled={!grams || adding}>{adding ? 'Adicionando…' : `Adicionar em ${title}`}</Button>
        </div>
      ) : (
        <>
          <header className="flex items-center gap-3 border-b border-zinc-900 p-4">
            <button onClick={() => dismiss(onClose)} className="shrink-0 text-zinc-400">Fechar</button>
            <Input autoFocus placeholder="Buscar alimento (ex: frango grelhado)" value={query} onChange={(e) => setQuery(e.target.value)} />
            <button disabled={busy} onClick={() => { setNotice(''); setScanning(true) }} className="shrink-0 rounded-lg border border-zinc-700 px-3 py-2 text-sm text-lime-400" aria-label="Escanear código de barras">
              Código
            </button>
            <button disabled={busy} onClick={() => labelRef.current?.click()} className="shrink-0 rounded-lg border border-zinc-700 px-3 py-2 text-sm text-lime-400" aria-label="Foto da tabela nutricional">
              Tabela
            </button>
          </header>
          {notice && <p className="px-4 pt-3 text-sm text-amber-300">{notice}</p>}
          <ul className="flex-1 px-4 pb-8">
            {!results && recent.length > 0 && <li className="pt-3 text-xs uppercase tracking-wide text-zinc-600">Recentes</li>}
            {list.map((food) => (
              <li key={food.id}>
                <button onClick={() => pick(food)} className="w-full border-b border-zinc-900 py-3 text-left">
                  <p className="font-medium">{foodLabel(food.name)}</p>
                  <p className="text-xs text-zinc-500">
                    {round(food.kcal)} kcal · P {food.protein} · C {food.carbs} · G {food.fat} por 100g
                    {food.source === 'custom' && ' · seu'}
                  </p>
                </button>
              </li>
            ))}
            {results?.length === 0 && <li className="py-6 text-center text-zinc-500">Nada encontrado.</li>}
            <li>
              <button onClick={() => { setPrefill(null); setCreating(true) }} className="w-full py-4 text-center text-lime-400">+ Cadastrar alimento da embalagem</button>
            </li>
          </ul>
        </>
      )}
    </div>
  )
}
