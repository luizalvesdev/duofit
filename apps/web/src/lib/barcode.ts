// Reads product barcodes (EAN/UPC). Chrome on Android has a native BarcodeDetector; Safari, Firefox and the
// Android WebView don't, so those load a WebAssembly reader on demand.
type Detector = { detect: (source: CanvasImageSource | Blob) => Promise<{ rawValue: string }[]> }
type DetectorClass = { new (options: { formats: string[] }): Detector; getSupportedFormats(): Promise<string[]> }

const FORMATS = ['ean_13', 'ean_8', 'upc_a']

let loading: Promise<Detector> | null = null

async function load(): Promise<Detector> {
  const Native = (window as { BarcodeDetector?: DetectorClass }).BarcodeDetector
  if (Native) {
    const supported = await Native.getSupportedFormats().catch(() => [] as string[])
    if (FORMATS.every((f) => supported.includes(f))) return new Native({ formats: FORMATS })
  }
  const [{ BarcodeDetector, prepareZXingModule }, { default: wasmUrl }] = await Promise.all([
    import('barcode-detector/ponyfill'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ])
  // Served from our own site instead of the library's default CDN.
  prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) } })
  return new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] }) as Detector
}

export function barcodeDetector() {
  loading ??= load().catch((e) => {
    loading = null
    throw e
  })
  return loading
}

/** EAN/UPC check digit: catches a misread or mistyped code before it finds the wrong product. */
export function isValidBarcode(code: string) {
  if (!/^(\d{8}|\d{12,14})$/.test(code)) return false
  const sum = [...code].reverse().reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0)
  return sum % 10 === 0
}

export async function readBarcode(source: CanvasImageSource | Blob) {
  const detector = await barcodeDetector()
  const codes = await detector.detect(source)
  return codes.map((c) => c.rawValue).find(isValidBarcode) ?? null
}
