'use client'

import { useEffect, useRef } from 'react'

// A Mughal gateway in outline, behind the page. It sits still; the only motion
// is a purple-to-pink light that follows the pointer along the lines, on a spring.

const W = 600
const H = 900
const SPOT_RADIUS = 260
const STIFFNESS = 140
const DAMPING = 20

type Point = [number, number]

const cubic = (a: Point, b: Point, c: Point, d: Point, t: number): Point => {
  const u = 1 - t
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ]
}
const n = (v: number) => v.toFixed(1)

// the scalloped inner arch: lobes that bulge into the wall, meeting in points that face the opening
function cuspedArch(lobes: number) {
  const left: Point[] = []
  for (let i = 0; i <= lobes; i++) left.push(cubic([176, 520], [176, 410], [236, 318], [300, 262], i / lobes))
  const right = left
    .slice(0, -1)
    .reverse()
    .map(([x, y]): Point => [W - x, y])
  const points = [...left, ...right]
  let d = `M176 ${H} L${n(points[0][0])} ${n(points[0][1])}`
  for (let i = 1; i < points.length; i++) {
    const [px, py] = points[i - 1]
    const [x, y] = points[i]
    const r = Math.hypot(x - px, y - py) * 0.6
    d += ` A${n(r)} ${n(r)} 0 0 1 ${n(x)} ${n(y)}`
  }
  return `${d} L424 ${H}`
}

// a small pointed niche standing on (x, base)
const niche = (x: number, base: number, width: number, height: number) => {
  const shoulder = base - height * 0.62
  const top = base - height
  const mid = x + width / 2
  return `M${n(x)} ${n(base)} L${n(x)} ${n(shoulder)} C${n(x)} ${n(shoulder - height * 0.2)} ${n(x + width * 0.28)} ${n(top + height * 0.1)} ${n(mid)} ${n(top)} C${n(x + width * 0.72)} ${n(top + height * 0.1)} ${n(x + width)} ${n(shoulder - height * 0.2)} ${n(x + width)} ${n(shoulder)} L${n(x + width)} ${n(base)}`
}

const frieze = Array.from({ length: 7 }, (_, i) => niche(117 + i * 53, 128, 42, 50)).join(' ')
const sideNiches = [330, 510, 690, 870]
  .flatMap((base) => [niche(62, base, 40, 150), niche(498, base, 40, 150)])
  .join(' ')
const parapet = Array.from({ length: 20 }, (_, i) => {
  const x = 40 + i * 26
  return `M${x} 60 L${x} 50 L${x + 13} 38 L${x + 26} 50 L${x + 26} 60`
}).join(' ')
// slender corner shaft with a bulb and a point on top
const finial = (x: number) =>
  `M${x - 7} 60 L${x - 7} 22 M${x + 7} 60 L${x + 7} 22 M${x - 11} 22 L${x + 11} 22 M${x - 8} 22 C${x - 15} 10 ${x - 5} 4 ${x} -8 C${x + 5} 4 ${x + 15} 10 ${x + 8} 22`
const rosette = (cx: number, cy: number) => {
  let petals = ''
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    petals += `M${n(cx + Math.cos(a) * 9)} ${n(cy + Math.sin(a) * 9)} L${n(cx + Math.cos(a) * 21)} ${n(cy + Math.sin(a) * 21)} `
  }
  // ring around the petals
  return `${petals}M${cx - 26} ${cy} A26 26 0 1 0 ${cx + 26} ${cy} A26 26 0 1 0 ${cx - 26} ${cy}`
}

const LINES = [
  // outer frame, doubled
  `M40 ${H} L40 60 L560 60 L560 ${H}`,
  `M54 ${H} L54 74 L546 74 L546 ${H}`,
  // inner frame around the arch, and the band of niches above it
  `M110 ${H} L110 140 L490 140 L490 ${H}`,
  'M110 140 L110 74 M490 140 L490 74',
  frieze,
  sideNiches,
  // the great arch and its reveal
  `M130 ${H} L130 470 C130 350 205 255 300 170 C395 255 470 350 470 470 L470 ${H}`,
  `M146 ${H} L146 474 C146 362 216 274 300 194 C384 274 454 362 454 474 L454 ${H}`,
  cuspedArch(5),
  // doorway set deep inside
  `M236 ${H} L236 664 C236 612 266 574 300 546 C334 574 364 612 364 664 L364 ${H}`,
  'M176 664 L236 664 M364 664 L424 664',
  // spandrel rosettes
  rosette(170, 222),
  rosette(430, 222),
  parapet,
  finial(40),
  finial(560),
  // plinth
  `M54 ${H - 22} L110 ${H - 22} M490 ${H - 22} L546 ${H - 22}`,
].join(' ')

export function ArchBackground() {
  const svg = useRef<SVGSVGElement>(null)
  const spot = useRef<SVGCircleElement>(null)
  const glow = useRef<SVGUseElement>(null)

  useEffect(() => {
    const root = svg.current
    const circle = spot.current
    const lit = glow.current
    if (!root || !circle || !lit) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const light = { x: W / 2, y: H / 2, on: 0, vx: 0, vy: 0, von: 0 }
    const target = { x: W / 2, y: H / 2, on: 0 }
    let frame = 0
    let last = 0

    const tick = (now: number) => {
      const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60)
      last = now
      const step = (pos: 'x' | 'y' | 'on', vel: 'vx' | 'vy' | 'von') => {
        light[vel] += (STIFFNESS * (target[pos] - light[pos]) - DAMPING * light[vel]) * dt
        light[pos] += light[vel] * dt
      }
      step('x', 'vx')
      step('y', 'vy')
      step('on', 'von')
      circle.setAttribute('cx', light.x.toFixed(1))
      circle.setAttribute('cy', light.y.toFixed(1))
      lit.style.opacity = Math.max(0, Math.min(1, light.on)).toFixed(3)
      const moving =
        Math.abs(light.vx) + Math.abs(light.vy) > 0.5 ||
        Math.abs(light.von) > 0.002 ||
        Math.abs(target.x - light.x) + Math.abs(target.y - light.y) > 0.5 ||
        Math.abs(target.on - light.on) > 0.002
      frame = moving ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    const onMove = (event: PointerEvent) => {
      const matrix = root.getScreenCTM()
      if (!matrix) return
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
      // the first time the light appears, start it under the pointer instead of sliding in from the middle
      if (target.on === 0 && light.on < 0.01) {
        light.x = point.x
        light.y = point.y
      }
      target.x = point.x
      target.y = point.y
      target.on = 1
      wake()
    }
    const onLeave = () => {
      target.on = 0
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
    <svg ref={svg} className="arch-background" viewBox={`0 -12 ${W} ${H + 12}`} aria-hidden>
      <defs>
        <path id="arch-lines" d={LINES} />
        <linearGradient id="arch-tint" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--intro-purple)" />
          <stop offset="1" stopColor="var(--intro-pink)" />
        </linearGradient>
        <radialGradient id="arch-spot">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="arch-mask" maskUnits="userSpaceOnUse" x="0" y="-12" width={W} height={H + 12}>
          <circle ref={spot} cx={W / 2} cy={H / 2} r={SPOT_RADIUS} fill="url(#arch-spot)" />
        </mask>
      </defs>
      <use href="#arch-lines" className="arch-base" />
      <use ref={glow} href="#arch-lines" className="arch-glow" mask="url(#arch-mask)" style={{ opacity: 0 }} />
    </svg>
  )
}
