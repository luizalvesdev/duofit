import { searchable } from '../search'
import type { Answers } from './questionnaire'

type Staple = { key: string; label: string; names: string[] }

/**
 * Everyday Brazilian foods. They are what the person ticks under "what I have at home", and also the default
 * choices of the diet AI: the food table has plenty of entries almost nobody eats daily (abiu, kiwi, jambo).
 * `names` are exact names in the food table.
 */
export const STAPLE_GROUPS: { title: string; items: Staple[] }[] = [
  {
    title: 'Carnes, peixes e ovos',
    items: [
      { key: 'peito_frango', label: 'Peito de frango', names: ['Frango, peito, sem pele, grelhado', 'Frango, peito, sem pele, cozido'] },
      { key: 'coxa_frango', label: 'Coxa ou sobrecoxa', names: ['Frango, sobrecoxa, sem pele, assada', 'Frango, coxa, sem pele, cozida'] },
      { key: 'ovo', label: 'Ovo', names: ['Ovo, de galinha, inteiro, cozido/10minutos', 'Ovo, de galinha, inteiro, frito', 'Ovo, de galinha, clara, cozida/10minutos'] },
      { key: 'carne_moida', label: 'Carne moída', names: ['Carne, bovina, acém, moído, cozido'] },
      { key: 'patinho', label: 'Patinho', names: ['Carne, bovina, patinho, sem gordura, grelhado'] },
      { key: 'alcatra', label: 'Alcatra', names: ['Carne, bovina, miolo de alcatra, sem gordura, grelhado'] },
      { key: 'contrafile', label: 'Contrafilé', names: ['Carne, bovina, contra-filé, sem gordura, grelhado'] },
      { key: 'coxao_mole', label: 'Coxão mole', names: ['Carne, bovina, coxão mole, sem gordura, cozido'] },
      { key: 'lombo_porco', label: 'Lombo de porco', names: ['Porco, lombo, assado'] },
      { key: 'bisteca', label: 'Bisteca de porco', names: ['Porco, bisteca, grelhada'] },
      { key: 'atum', label: 'Atum em lata', names: ['Atum, conserva em óleo'] },
      { key: 'sardinha', label: 'Sardinha', names: ['Sardinha, assada', 'Sardinha, conserva em óleo'] },
      { key: 'tilapia_merluza', label: 'Peixe branco (merluza)', names: ['Merluza, filé, assado'] },
      { key: 'salmao', label: 'Salmão', names: ['Salmão, sem pele, fresco, grelhado'] },
      { key: 'presunto', label: 'Presunto magro', names: ['Presunto, sem capa de gordura'] },
    ],
  },
  {
    title: 'Leite e queijos',
    items: [
      { key: 'leite_integral', label: 'Leite integral', names: ['Leite, de vaca, integral (rótulo típico)'] },
      { key: 'leite_desnatado', label: 'Leite desnatado', names: ['Leite, de vaca, desnatado (rótulo típico)'] },
      { key: 'iogurte', label: 'Iogurte natural', names: ['Iogurte, natural', 'Iogurte, natural, desnatado'] },
      { key: 'queijo_minas', label: 'Queijo minas', names: ['Queijo, minas, frescal'] },
      { key: 'mucarela', label: 'Muçarela', names: ['Queijo, mozarela'] },
      { key: 'queijo_prato', label: 'Queijo prato', names: ['Queijo, prato'] },
      { key: 'requeijao', label: 'Requeijão', names: ['Queijo, requeijão, cremoso'] },
      { key: 'ricota', label: 'Ricota', names: ['Queijo, ricota'] },
      { key: 'whey', label: 'Whey', names: ['Whey protein concentrado (rótulo típico)'] },
    ],
  },
  {
    title: 'Arroz, pães e massas',
    items: [
      { key: 'arroz_branco', label: 'Arroz branco', names: ['Arroz, tipo 1, cozido'] },
      { key: 'arroz_integral', label: 'Arroz integral', names: ['Arroz, integral, cozido'] },
      { key: 'macarrao', label: 'Macarrão', names: ['Macarrão, trigo, cru'] },
      { key: 'pao_frances', label: 'Pão francês', names: ['Pão, trigo, francês'] },
      { key: 'pao_integral', label: 'Pão de forma integral', names: ['Pão, trigo, forma, integral'] },
      { key: 'aveia', label: 'Aveia', names: ['Aveia, flocos, crua'] },
      { key: 'tapioca', label: 'Tapioca com manteiga', names: ['Tapioca, com manteiga'] },
      { key: 'cuscuz', label: 'Cuscuz de milho', names: ['Cuscuz, de milho, cozido com sal'] },
      { key: 'batata', label: 'Batata', names: ['Batata, inglesa, cozida'] },
      { key: 'batata_doce', label: 'Batata-doce', names: ['Batata, doce, cozida'] },
      { key: 'mandioca', label: 'Mandioca', names: ['Mandioca, cozida'] },
      { key: 'farofa', label: 'Farinha de mandioca', names: ['Farinha, de mandioca, torrada'] },
      { key: 'milho', label: 'Milho em lata', names: ['Milho, verde, enlatado, drenado'] },
    ],
  },
  {
    title: 'Feijão e grãos',
    items: [
      { key: 'feijao_carioca', label: 'Feijão carioca', names: ['Feijão, carioca, cozido'] },
      { key: 'feijao_preto', label: 'Feijão preto', names: ['Feijão, preto, cozido'] },
      { key: 'lentilha', label: 'Lentilha', names: ['Lentilha, cozida'] },
      { key: 'ervilha', label: 'Ervilha', names: ['Ervilha, enlatada, drenada'] },
      { key: 'tofu', label: 'Tofu', names: ['Soja, queijo (tofu)'] },
      { key: 'amendoim', label: 'Amendoim', names: ['Amendoim, torrado, salgado'] },
      { key: 'pasta_amendoim', label: 'Pasta de amendoim', names: ['Pasta de amendoim integral (rótulo típico)'] },
      { key: 'castanhas', label: 'Castanhas', names: ['Castanha-de-caju, torrada, salgada', 'Castanha-do-Brasil, crua'] },
    ],
  },
  {
    title: 'Verduras e legumes',
    items: [
      { key: 'alface', label: 'Alface', names: ['Alface, crespa, crua'] },
      { key: 'tomate', label: 'Tomate', names: ['Tomate, com semente, cru'] },
      { key: 'cebola', label: 'Cebola', names: ['Cebola, crua'] },
      { key: 'cenoura', label: 'Cenoura', names: ['Cenoura, crua', 'Cenoura, cozida'] },
      { key: 'brocolis', label: 'Brócolis', names: ['Brócolis, cozido'] },
      { key: 'couve', label: 'Couve', names: ['Couve, manteiga, refogada'] },
      { key: 'repolho', label: 'Repolho', names: ['Repolho, branco, cru'] },
      { key: 'pepino', label: 'Pepino', names: ['Pepino, cru'] },
      { key: 'abobrinha', label: 'Abobrinha', names: ['Abobrinha, italiana, cozida'] },
      { key: 'abobora', label: 'Abóbora', names: ['Abóbora, cabotian, cozida'] },
      { key: 'beterraba', label: 'Beterraba', names: ['Beterraba, cozida'] },
      { key: 'chuchu', label: 'Chuchu', names: ['Chuchu, cozido'] },
      { key: 'vagem', label: 'Vagem', names: ['Vagem, crua'] },
      { key: 'couve_flor', label: 'Couve-flor', names: ['Couve-flor, cozida'] },
    ],
  },
  {
    title: 'Frutas',
    items: [
      { key: 'banana', label: 'Banana', names: ['Banana, prata, crua', 'Banana, nanica, crua'] },
      { key: 'maca', label: 'Maçã', names: ['Maçã, Fuji, com casca, crua'] },
      { key: 'laranja', label: 'Laranja', names: ['Laranja, pêra, crua'] },
      { key: 'mamao', label: 'Mamão', names: ['Mamão, Papaia, cru'] },
      { key: 'melancia', label: 'Melancia', names: ['Melancia, crua'] },
      { key: 'melao', label: 'Melão', names: ['Melão, cru'] },
      { key: 'abacaxi', label: 'Abacaxi', names: ['Abacaxi, cru'] },
      { key: 'manga', label: 'Manga', names: ['Manga, Palmer, crua'] },
      { key: 'morango', label: 'Morango', names: ['Morango, cru'] },
      { key: 'uva', label: 'Uva', names: ['Uva, Itália, crua'] },
      { key: 'mexerica', label: 'Mexerica', names: ['Tangerina, Poncã, crua'] },
      { key: 'abacate', label: 'Abacate', names: ['Abacate, cru'] },
    ],
  },
  {
    title: 'Para cozinhar',
    items: [
      { key: 'azeite', label: 'Azeite', names: ['Azeite, de oliva, extra virgem'] },
      { key: 'oleo', label: 'Óleo', names: ['Óleo, de soja'] },
      { key: 'manteiga', label: 'Manteiga', names: ['Manteiga, com sal'] },
      { key: 'mel', label: 'Mel', names: ['Mel, de abelha'] },
    ],
  },
]

// Good to have on the list at home, but never suggested by default.
const NOT_DEFAULT = new Set(['presunto', 'mel', 'manteiga', 'oleo', 'castanhas', 'salmao', 'tofu'])

const staples = STAPLE_GROUPS.flatMap((g) => g.items)
const byKey = new Map(staples.map((s) => [s.key, s]))
const defaultNames = new Set(staples.filter((s) => !NOT_DEFAULT.has(s.key)).flatMap((s) => s.names))

/** A food the diet AI may suggest without the person having mentioned it. */
export const isEveryday = (name: string) => defaultNames.has(name)

/** Key used for the person's own registered foods in the same list. */
export const ownFoodKey = (id: string) => `food:${id}`

export type HomeAnswers = Pick<Answers, 'homeFoods' | 'homeFoodsExtra' | 'homeOnly'>

export const hasHomeFoods = (a: HomeAnswers) => !!a.homeFoods?.length || !!a.homeFoodsExtra?.trim()

/** A couple shares the kitchen: whoever did not fill in the list uses the other person's. */
export function withSharedHome(own: Answers, others: Answers[]): Answers {
  if (hasHomeFoods(own)) return own
  const shared = others.find(hasHomeFoods)
  return shared ? { ...own, homeFoods: shared.homeFoods, homeFoodsExtra: shared.homeFoodsExtra, homeOnly: shared.homeOnly } : own
}

type Named = { id: string; name: string; searchName: string; ownerId: string | null }

const NEGATIVE = /\b(evit\w*|nao|sem|menos|exceto|odeio|detesto|nunca)\b/
const FILLER = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'e', 'em', 'prefiro', 'gosto', 'como', 'tenho', 'muito', 'mais'])
const PREPARED = /frit|milanesa|recheado|empanad|doce|calda|polpa|suco|enlatad|congelad|farinha|bolo|biscoito/
const COOKED = /cozid|assad|grelhad|refogad/
const RAW = /\bcru[as]?s?\b/
const stem = (w: string) => w.replace(/(oes|aes)$/, 'ao').replace(/([rz])es$/, '$1').replace(/s$/, '')

/** Finds the foods named in a free text ("kiwi, pão de queijo"). Items it can't find are returned in `unknown`. */
export function foodsFromText<F extends Named>(text: string, all: F[]) {
  const found: F[] = []
  const unknown: string[] = []
  for (const raw of text.split(/[,;.\n]|\se\s/)) {
    const item = searchable(raw)
    if (!item || NEGATIVE.test(item)) continue
    const words = item.split(' ').filter((w) => w.length >= 2 && !FILLER.has(w)).map(stem)
    if (!words.length) continue
    const matches = all.filter((f) => {
      const name = f.searchName.split(' ').map(stem)
      return words.every((w) => name.includes(w))
    })
    const asked = words.some((w) => PREPARED.test(w))
    const hasCooked = matches.some((f) => COOKED.test(f.searchName))
    const hits = matches
      .map((f) => {
        // Own foods first, then everyday ones, then the plainest entry that starts with what was typed.
        const rank = (f.ownerId ? -8 : 0) + (isEveryday(f.name) ? -4 : 0) + (stem(f.searchName.split(' ')[0]) === words[0] ? -2 : 0) + (!asked && PREPARED.test(f.searchName) ? 4 : 0) + (hasCooked && RAW.test(f.searchName) ? 1 : 0)
        return { f, rank }
      })
      .sort((a, b) => a.rank - b.rank || a.f.name.length - b.f.name.length)
    // Equally good matches all count: "frango" means breast or thigh.
    if (hits.length) found.push(...hits.filter((h) => h.rank === hits[0].rank).slice(0, 4).map((h) => h.f))
    else unknown.push(raw.trim())
  }
  return { found, unknown }
}

/** Turns the ticked keys and the free text into real foods. */
export function homeFoodsOf<F extends Named>(answers: HomeAnswers, all: F[]) {
  const ids = new Set<string>()
  const byName = new Map(all.filter((f) => !f.ownerId).map((f) => [f.name, f]))
  const own = new Map(all.filter((f) => f.ownerId).map((f) => [ownFoodKey(f.id), f]))
  for (const key of answers.homeFoods ?? []) {
    const mine = own.get(key)
    if (mine) ids.add(mine.id)
    for (const name of byKey.get(key)?.names ?? []) {
      const food = byName.get(name)
      if (food) ids.add(food.id)
    }
  }
  const extra = foodsFromText(answers.homeFoodsExtra ?? '', all)
  for (const f of extra.found) ids.add(f.id)
  return { ids, unknown: extra.unknown }
}
