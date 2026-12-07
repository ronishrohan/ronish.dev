'use client'

import { useEffect, useRef } from 'react'

// Three small line-drawn cats along the bottom edge. They sit still; the only
// motion is the awake cats' pupils following the pointer, on a spring.

const STIFFNESS = 170
const DAMPING = 22

function Eye({ cx, cy, r, reach }: { cx: number; cy: number; r: number; reach: number }) {
  return (
    <>
      <circle cx={cx} cy={cy} r={r} />
      <circle className="cat-pupil" data-reach={reach} cx={cx} cy={cy} r={r * 0.45} />
    </>
  )
}

export function Cats() {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = root.current
    if (!host) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const pupils = [...host.querySelectorAll<SVGCircleElement>('.cat-pupil')].map((el) => ({
      el,
      reach: Number(el.dataset.reach),
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      tx: 0,
      ty: 0,
    }))
    let frame = 0
    let last = 0

    const tick = (now: number) => {
      const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60)
      last = now
      let moving = false
      for (const p of pupils) {
        p.vx += (STIFFNESS * (p.tx - p.x) - DAMPING * p.vx) * dt
        p.vy += (STIFFNESS * (p.ty - p.y) - DAMPING * p.vy) * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.el.style.transform = `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px)`
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.02 || Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.02) moving = true
      }
      frame = moving ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    // each pupil leans towards the pointer, further the further away it is, up to its reach
    const onMove = (event: PointerEvent) => {
      for (const p of pupils) {
        const box = p.el.getBoundingClientRect()
        const dx = event.clientX - (box.left + box.width / 2 - p.x)
        const dy = event.clientY - (box.top + box.height / 2 - p.y)
        const distance = Math.hypot(dx, dy) || 1
        const pull = Math.min(1, distance / 160) * p.reach
        p.tx = (dx / distance) * pull
        p.ty = (dy / distance) * pull
      }
      wake()
    }
    const onLeave = () => {
      for (const p of pupils) p.tx = p.ty = 0
      wake()
    }

    addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <div ref={root} className="cats" aria-hidden>
      {/* peeking up over the bottom edge */}
      <svg className="cat cat-peek" viewBox="0 0 140 62">
        <path d="M14 63 C12 44 18 32 26 26 L22 4 L46 18 C60 13 80 13 94 18 L118 4 L114 26 C122 32 128 44 126 63" />
        <path d="M29 21 L28 12 L37 17 M111 21 L112 12 L103 17" />
        <Eye cx={50} cy={43} r={7} reach={3} />
        <Eye cx={90} cy={43} r={7} reach={3} />
        <path d="M67 54 L73 54 L70 58 Z" />
        <path d="M32 53 L5 49 M32 57 L6 60 M108 53 L135 49 M108 57 L134 60" />
      </svg>

      {/* asleep in a loaf */}
      <svg className="cat cat-loaf" viewBox="0 0 170 80">
        <path d="M34 79 C18 79 11 66 14 54 C8 49 8 38 14 32 L12 13 L28 24 C34 22 42 22 48 25 L63 13 L62 34 C80 26 110 24 132 30 C152 36 163 52 158 66 C156 75 150 79 142 79" />
        <path d="M23 42 C26 45 30 45 33 42 M44 42 C47 45 51 45 54 42" />
        <path d="M36.5 49 L40.5 49 L38.5 52 Z M38.5 52 C37.5 55 34.5 55 33.5 53 M38.5 52 C39.5 55 42.5 55 43.5 53" />
        <path d="M21 50 L5 48 M21 53 L6 56" />
        <path d="M157 68 C148 61 120 63 100 68 C92 70 88 74 92 78" />
        <path d="M40 79 C40 72 52 72 52 79 M58 79 C58 72 70 72 70 79" />
      </svg>

      {/* sitting, tail curled */}
      <svg className="cat cat-sit" viewBox="0 0 130 140">
        <path d="M36 40 L32 12 L52 25 C57 23 63 23 68 25 L88 12 L84 40 C88 54 78 67 60 67 C42 67 32 54 36 40 Z" />
        <path d="M46 64 C34 78 28 96 30 116 C31 131 38 139 48 139 L74 139 C84 139 90 131 91 116 C92 96 86 78 74 64" />
        <path d="M52 104 L52 139 M68 104 L68 139" />
        <path d="M90 124 C104 127 117 118 114 102 C113 94 106 92 104 99" />
        <Eye cx={50} cy={43} r={4.6} reach={2} />
        <Eye cx={70} cy={43} r={4.6} reach={2} />
        <path d="M57.5 51 L62.5 51 L60 54 Z M60 54 C59 57.5 55 57.5 54 55.5 M60 54 C61 57.5 65 57.5 66 55.5" />
        <path d="M44 51 L26 48 M44 54 L27 57 M76 51 L94 48 M76 54 L93 57" />
      </svg>
    </div>
  )
}
