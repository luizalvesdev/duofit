import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'

const HOLD_MS = 350
const SLOP = 8
const EDGE = 90
const SETTLE_MS = 180

type Drag = { from: number; over: number; dy: number; settling: boolean }
type Slot = { top: number; height: number }

// Long-press an item, then drag it up/down to reorder. While dragging, `active` is true so the list can render
// compact items; the other items slide out of the way and the dragged one snaps into its slot on release.
// `version` must change when the reordered list arrives (e.g. the live-query result), which ends the drop animation.
export function useDragReorder(onMove: (from: number, to: number) => unknown, version: unknown) {
  const [drag, setDrag] = useState<Drag | null>(null)
  const items = useRef<(HTMLElement | null)[]>([])
  const slots = useRef<Slot[]>([])
  const hold = useRef<{ index: number; x: number; y: number; timer: number } | null>(null)
  const live = useRef<{ from: number; over: number; pointerY: number; startDocY: number; measured: boolean; raf: number } | null>(null)
  const onMoveRef = useRef(onMove)
  onMoveRef.current = onMove

  const update = () => {
    const l = live.current
    if (!l || !l.measured) return
    const dy = l.pointerY + window.scrollY - l.startDocY
    const self = slots.current[l.from]
    const center = self.top + self.height / 2 + dy
    l.over = slots.current.filter((s, j) => j !== l.from && s.top + s.height / 2 < center).length
    setDrag({ from: l.from, over: l.over, dy, settling: false })
  }

  const end = () => {
    const l = live.current
    live.current = null
    if (!l) return
    cancelAnimationFrame(l.raf)
    // The click that follows pointerup would open the thumbnail preview or the menu: swallow it.
    const swallow = (e: Event) => {
      e.stopPropagation()
      e.preventDefault()
    }
    window.addEventListener('click', swallow, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 400)

    const s = slots.current
    const { from, over } = l
    if (!l.measured || from === over) {
      setDrag((d) => d && { ...d, dy: 0, settling: true })
      setTimeout(() => setDrag(null), SETTLE_MS)
      return
    }
    const dy = over > from ? s[over].top + s[over].height - (s[from].top + s[from].height) : s[over].top - s[from].top
    setDrag({ from, over, dy, settling: true })
    setTimeout(() => void onMoveRef.current(from, over), SETTLE_MS)
  }

  // Reordered list arrived: drop the transforms before paint so nothing jumps.
  useLayoutEffect(() => {
    setDrag((d) => (d?.settling && d.from !== d.over ? null : d))
  }, [version])

  // Items just went compact: keep the grabbed one under the finger, then measure the slots.
  useLayoutEffect(() => {
    const l = live.current
    if (!drag || !l || l.measured) return
    const rect = items.current[l.from]?.getBoundingClientRect()
    if (!rect) return
    window.scrollBy(0, rect.top + rect.height / 2 - l.pointerY)
    slots.current = items.current.map((el) => {
      const r = el?.getBoundingClientRect() ?? { top: 0, height: 0 }
      return { top: r.top + window.scrollY, height: r.height }
    })
    l.startDocY = l.pointerY + window.scrollY
    l.measured = true
    const scroll = () => {
      if (!live.current) return
      const y = live.current.pointerY
      const speed = y < EDGE ? -(EDGE - y) / 5 : y > window.innerHeight - EDGE ? (y - window.innerHeight + EDGE) / 5 : 0
      if (speed) {
        window.scrollBy(0, speed)
        update()
      }
      live.current.raf = requestAnimationFrame(scroll)
    }
    l.raf = requestAnimationFrame(scroll)
  }, [drag])

  useEffect(() => {
    const cancelHold = () => {
      if (hold.current) clearTimeout(hold.current.timer)
      hold.current = null
    }
    const move = (e: PointerEvent) => {
      if (live.current) {
        live.current.pointerY = e.clientY
        update()
      } else if (hold.current && Math.hypot(e.clientX - hold.current.x, e.clientY - hold.current.y) > SLOP) {
        cancelHold()
      }
    }
    const up = () => {
      cancelHold()
      end()
    }
    // Registered up front as non-passive so it can stop the page from scrolling once a drag starts.
    const touchMove = (e: TouchEvent) => {
      if (live.current) e.preventDefault()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('touchmove', touchMove, { passive: false })
    return () => {
      cancelHold()
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('touchmove', touchMove)
    }
  }, [])

  const handle = (index: number) => ({
    onPointerDown: (e: ReactPointerEvent) => {
      if (e.button !== 0 || live.current || drag) return
      const { clientX: x, clientY: y } = e
      const timer = window.setTimeout(() => {
        hold.current = null
        navigator.vibrate?.(30)
        live.current = { from: index, over: index, pointerY: y, startDocY: 0, measured: false, raf: 0 }
        setDrag({ from: index, over: index, dy: 0, settling: false })
      }, HOLD_MS)
      hold.current = { index, x, y, timer }
    },
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  })

  const itemStyle = (index: number): CSSProperties | undefined => {
    if (!drag) return undefined
    const { from, over, dy, settling } = drag
    if (index === from) {
      return {
        transform: `translateY(${dy}px) scale(${settling ? 1 : 1.02})`,
        transition: settling ? `transform ${SETTLE_MS}ms ease-out` : 'none',
        position: 'relative',
        zIndex: 20,
        boxShadow: '0 12px 32px rgb(0 0 0 / 0.5)',
      }
    }
    const s = slots.current
    if (s.length < 2 || !s[from]) return undefined
    const gap = s[1].top - s[0].top - s[0].height
    const shift = s[from].height + gap
    const offset = from < over && index > from && index <= over ? -shift : from > over && index >= over && index < from ? shift : 0
    return { transform: `translateY(${offset}px)`, transition: `transform ${SETTLE_MS}ms ease` }
  }

  return {
    active: drag !== null,
    dragging: drag?.from ?? null,
    handle,
    itemStyle,
    itemRef: (index: number) => (el: HTMLElement | null) => {
      items.current[index] = el
    },
  }
}
