import { api } from './api'
import type { Food } from './diet'

export type Macro = 'kcal' | 'protein' | 'carbs' | 'fat'

/** A packaged product, per 100 g. `null` = the source didn't have that value, so the person has to fill it in. */
export type ProductData = { name: string; servingGrams: number | null } & Record<Macro, number | null>

export type CompleteProduct = { name: string; servingGrams: number | null } & Record<Macro, number>

export const isComplete = (p: ProductData): p is CompleteProduct => [p.kcal, p.protein, p.carbs, p.fat].every((v) => v !== null)

/** `saved` = a food this person already registered with that barcode. */
export const lookupBarcode = (code: string) => api<(ProductData & { saved?: false }) | (Food & { saved: true })>(`/diet/foods/barcode/${code}`)

const MAX_SIDE = 1568

// Phone photos have several MB; the AI reads them at this size anyway.
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file)
    const ratio = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * ratio)
    canvas.height = Math.round(bitmap.height * ratio)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('encode_failed'))), 'image/jpeg', 0.88))
  } catch {
    return file
  }
}

/** Reads a nutrition-table photo. Returns null when no value could be read from it. */
export async function readLabel(file: File): Promise<ProductData | null> {
  const image = await shrink(file)
  const dataUrl = await new Promise<string>((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result as string)
    r.onerror = () => rej(r.error)
    r.readAsDataURL(image)
  })
  const data = await api<Omit<ProductData, 'name'> & { name?: string | null }>('/ai/nutrition-from-label', {
    method: 'POST',
    body: { image: dataUrl.split(',')[1], mediaType: image.type },
  })
  if ([data.kcal, data.protein, data.carbs, data.fat].every((v) => v === null)) return null
  return { ...data, name: data.name ?? '', servingGrams: data.servingGrams || null }
}

/** True when the calories don't match the macros, a sign that some value was misread or mistyped. */
export function looksWrong(v: Record<Macro, number | null>) {
  if (v.kcal === null || v.protein === null || v.carbs === null || v.fat === null) return false
  const fromMacros = v.protein * 4 + v.carbs * 4 + v.fat * 9
  const gap = Math.abs(fromMacros - v.kcal)
  return gap > 40 && gap > v.kcal * 0.3
}
