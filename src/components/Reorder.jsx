import { useEffect, useRef } from 'react'

const HOLD_MS = 250
const SKIP = 'button, input, textarea, select, a, label, summary'

// Press and hold a child, drag it, let go. Adds nothing visible until you do.
export default function Reorder({ ids, onReorder, children, style }) {
  const box = useRef(null)
  const cleanup = useRef(null)
  useEffect(() => () => cleanup.current?.(), [])

  function down(e) {
    if (ids.length < 2 || e.button !== 0 || cleanup.current || e.target.closest(SKIP)) return
    const item = [...box.current.children].find(c => c.contains(e.target))
    if (!item) return
    const scroller = box.current.closest('.content') || document.scrollingElement
    const from = [...box.current.children].indexOf(item)
    const startX = e.clientX, startY = e.clientY, startScroll = scroller.scrollTop
    let dragging = false, y = startY

    const timer = setTimeout(() => {
      dragging = true
      window.getSelection()?.removeAllRanges()
      document.body.style.userSelect = 'none'
      document.body.style.cursor = 'grabbing'
      Object.assign(item.style, { position: 'relative', zIndex: 5, opacity: '0.9' })
    }, HOLD_MS)

    const move = ev => {
      y = ev.clientY
      // Moving before the hold finishes means scrolling or selecting, not dragging
      if (!dragging) { if (Math.hypot(ev.clientX - startX, y - startY) > 8) end(); return }
      const rect = scroller.getBoundingClientRect()
      if (y < rect.top + 60) scroller.scrollTop -= 12
      if (y > rect.bottom - 60) scroller.scrollTop += 12
      item.style.transform = `translateY(${y - startY + scroller.scrollTop - startScroll}px)`
    }
    const blockScroll = ev => { if (dragging) ev.preventDefault() }
    const blockMenu = ev => ev.preventDefault()

    function end(ev) {
      clearTimeout(timer)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      window.removeEventListener('touchmove', blockScroll)
      window.removeEventListener('contextmenu', blockMenu)
      cleanup.current = null
      if (!dragging) return
      // Swallow the click that follows a drag, so the card does not open
      const swallow = c => c.stopPropagation()
      window.addEventListener('click', swallow, true)
      setTimeout(() => window.removeEventListener('click', swallow, true), 50)
      const others = [...box.current.children].filter(c => c !== item)
      const to = others.filter(c => { const r = c.getBoundingClientRect(); return r.top + r.height / 2 < y }).length
      Object.assign(item.style, { position: '', zIndex: '', opacity: '', transform: '' })
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
      if (ev?.type === 'pointerup' && to !== from) {
        const next = ids.filter((_, i) => i !== from)
        next.splice(to, 0, ids[from])
        onReorder(next)
      }
    }

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    window.addEventListener('touchmove', blockScroll, { passive: false })
    window.addEventListener('contextmenu', blockMenu)
    cleanup.current = end
  }

  return <div ref={box} onPointerDown={down} style={style}>{children}</div>
}
