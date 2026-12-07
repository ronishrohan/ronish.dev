'use client'

import { useEffect, useRef } from 'react'

// A worn photo with halftone flowers thrown across it, growing leftward (the
// drawing is laid out left-to-right and mirrored in CSS). The flowers are drawn
// soft, then printed through a 45° dot screen with a bad press: patchy ink,
// ragged dots, fibres where nothing took. Once the intro text has settled, the
// branch grows in from its root and the heads open.

const WIDTH = 1200
const HEIGHT = 1350
const INK = [186, 62, 112]
const SCREEN = 13 // dot pitch, in drawing units
const GROWTH = 3.6 // seconds for the whole branch to grow in

type Point = [number, number]
type Curve = [Point, Point, Point, Point]

const along = ([a, b, c, d]: Curve, t: number): Point => {
  const u = 1 - t
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ]
}
const from = (start: Point, lead: Point, approach: Point, end: Point): Curve => [start, [start[0] + lead[0], start[1] + lead[1]], approach, end]
const trace = (curve: Curve) => Array.from({ length: 71 }, (_, step) => along(curve, step / 70))

// two long stems enter as a pair; the rest branch off them
const upper: Curve = [[-30, 235], [260, 330], [560, 520], [930, 335]]
const lower: Curve = [[-30, 262], [300, 400], [700, 560], [1010, 515]]
const middle = from(along(lower, 0.28), [180, 90], [720, 640], [905, 705])
const diagonal = from(along(upper, 0.3), [160, 190], [820, 1000], [1230, 1110])
const drop = from(along(diagonal, 0.45), [40, 130], [610, 1130], [575, 1240])
const tail = from(along(diagonal, 0.62), [60, 110], [930, 1250], [985, 1370])

// starts and spans are on the growth timeline (0 to 1): a branch sets off as its parent's tip passes
const STEMS = [
  { curve: upper, strands: 3, weight: 1, starts: 0, spans: 0.55 },
  { curve: lower, strands: 2, weight: 0.9, starts: 0, spans: 0.52 },
  { curve: middle, strands: 2, weight: 0.8, starts: 0.15, spans: 0.33 },
  { curve: diagonal, strands: 3, weight: 1, starts: 0.17, spans: 0.5 },
  { curve: drop, strands: 2, weight: 0.75, starts: 0.4, spans: 0.26 },
  { curve: tail, strands: 2, weight: 0.75, starts: 0.48, spans: 0.26 },
].map((stem) => ({ ...stem, spine: trace(stem.curve) }))

// flower heads: where the filaments start, where the head sits, its size, and when it opens
const HEADS: { node: Point; at: Point; rx: number; ry: number; petals: number; starts: number }[] = [
  { node: [930, 335], at: [1030, 185], rx: 105, ry: 105, petals: 40, starts: 0.53 },
  { node: [1010, 515], at: [1090, 455], rx: 65, ry: 60, petals: 16, starts: 0.5 },
  { node: [905, 705], at: [985, 790], rx: 145, ry: 135, petals: 64, starts: 0.46 },
  { node: [575, 1240], at: [670, 1285], rx: 200, ry: 48, petals: 40, starts: 0.64 },
  { node: [1000, 625], at: [1095, 640], rx: 60, ry: 50, petals: 12, starts: 0.56 },
]
const OPENS = 0.36 // how long a head takes to open, on the growth timeline

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296
}

// smooth noise, 0 to 1, for the uneven press
const GRID = 64
const grid = (() => {
  const random = seeded(29)
  return Float32Array.from({ length: GRID * GRID }, random)
})()
const noise = (x: number, y: number) => {
  const cellX = Math.floor(x)
  const cellY = Math.floor(y)
  const mixX = (x - cellX) * (x - cellX) * (3 - 2 * (x - cellX))
  const mixY = (y - cellY) * (y - cellY) * (3 - 2 * (y - cellY))
  const at = (column: number, row: number) => grid[(((row % GRID) + GRID) % GRID) * GRID + (((column % GRID) + GRID) % GRID)]
  const top = at(cellX, cellY) + (at(cellX + 1, cellY) - at(cellX, cellY)) * mixX
  const bottom = at(cellX, cellY + 1) + (at(cellX + 1, cellY + 1) - at(cellX, cellY + 1)) * mixX
  return top + (bottom - top) * mixY
}

const line = (context: CanvasRenderingContext2D, points: Point[]) => {
  context.beginPath()
  points.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)))
  context.stroke()
}

function sketch(context: CanvasRenderingContext2D) {
  const random = seeded(11)
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.strokeStyle = '#000'

  // a line with a soft edge: a few passes, widest and faintest first
  const soft = (points: Point[], width: number, alpha: number) => {
    for (const [spread, strength] of [[2.6, 0.22], [1.7, 0.3], [1, 0.5]]) {
      context.globalAlpha = alpha * strength
      context.lineWidth = width * spread
      line(context, points)
    }
  }
  const blob = (x: number, y: number, radius: number, alpha: number) => {
    const fade = context.createRadialGradient(x, y, 0, x, y, radius)
    fade.addColorStop(0, `rgba(0,0,0,${alpha})`)
    fade.addColorStop(0.55, `rgba(0,0,0,${alpha * 0.7})`)
    fade.addColorStop(1, 'rgba(0,0,0,0)')
    context.globalAlpha = 1
    context.fillStyle = fade
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }

  for (const { spine, strands, weight } of STEMS) {
    const phase = random() * 6
    for (let strand = 0; strand < strands; strand++) {
      const lane = (strand - (strands - 1) / 2) * 15
      const points = spine.map(([x, y], step): Point => {
        const t = step / (spine.length - 1)
        const [nextX, nextY] = spine[step + 1] ?? [x + (x - spine[step - 1][0]), y + (y - spine[step - 1][1])]
        const length = Math.hypot(nextX - x, nextY - y) || 1
        // strands drift apart and back together along the stem, like a loose twist
        const offset = lane * (0.55 + 0.45 * Math.sin(t * 9 + phase + strand)) + Math.sin(t * 23 + strand * 2) * 2
        return [x - ((nextY - y) / length) * offset, y + ((nextX - x) / length) * offset]
      })
      soft(points, 8.5 * weight, 0.66)
    }
  }

  for (const head of HEADS) {
    blob(head.node[0], head.node[1], 26, 0.7)
    for (let petal = 0; petal < head.petals; petal++) {
      const angle = random() * Math.PI * 2
      const reach = Math.sqrt(random())
      const x = head.at[0] + Math.cos(angle) * head.rx * reach
      const y = head.at[1] + Math.sin(angle) * head.ry * reach
      // a filament from the node out to the petal, bowed a little
      const bow = (random() - 0.5) * 70
      const points: Point[] = []
      for (let step = 0; step <= 12; step++) {
        const t = step / 12
        const lift = Math.sin(t * Math.PI) * bow
        points.push([head.node[0] + (x - head.node[0]) * t + lift, head.node[1] + (y - head.node[1]) * t - lift * 0.4])
      }
      soft(points, 3.2, 0.7)
      blob(x, y, 12 + random() * 22, 0.25 + random() * 0.45)
    }
    // the dense heart of the head
    for (let core = 0; core < 3; core++) {
      blob(head.at[0] + (random() - 0.5) * head.rx * 0.7, head.at[1] + (random() - 0.5) * head.ry * 0.7, Math.min(head.rx, head.ry) * (0.3 + random() * 0.25), 0.34)
    }
  }

  // the drawing thins out toward its edges rather than ending in a cut
  context.globalAlpha = 1
  context.globalCompositeOperation = 'destination-in'
  for (const [x1, y1, x2, y2] of [[0, 0, 170, 0], [0, HEIGHT, 0, HEIGHT - 70], [WIDTH, 0, WIDTH - 130, 0]]) {
    const fade = context.createLinearGradient(x1, y1, x2, y2)
    fade.addColorStop(0, 'rgba(0,0,0,0)')
    fade.addColorStop(1, 'rgba(0,0,0,1)')
    context.fillStyle = fade
    context.fillRect(0, 0, WIDTH, HEIGHT)
  }
  context.globalCompositeOperation = 'source-over'
}

// print the soft drawing through the dot screen, badly
function print(draft: HTMLCanvasElement, target: HTMLCanvasElement, width: number, height: number) {
  target.width = width
  target.height = height
  const context = target.getContext('2d')
  if (!context) return
  context.imageSmoothingQuality = 'high'
  context.drawImage(draft, 0, 0, width, height)

  const random = seeded(5)
  const grit = Float32Array.from({ length: 4096 }, random)
  const image = context.getImageData(0, 0, width, height)
  const data = image.data
  const unit = WIDTH / width
  const pitch = ((Math.PI * 2) / SCREEN) * unit * Math.SQRT1_2
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4
      const drawn = data[index + 3] / 255
      data[index] = INK[0]
      data[index + 1] = INK[1]
      data[index + 2] = INK[2]
      if (drawn < 0.02) {
        data[index + 3] = 0
        continue
      }
      const speck = grit[(Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) & 4095]
      // ink took unevenly across the sheet
      const tone = drawn * (0.62 + 0.72 * noise(x * unit / 95, y * unit / 95))
      const threshold = 0.5 + 0.25 * (Math.cos((x + y) * pitch) + Math.cos((x - y) * pitch)) + (speck - 0.5) * 0.3
      let ink = Math.max(0, Math.min(1, (tone - threshold) * 7 + 0.5))
      // long fibres and pits in the paper where nothing printed
      if (noise(x * unit / 26, y * unit / 5) > 0.74 || noise(x * unit / 6 + 40, y * unit / 6) > 0.8) ink *= 0.12
      data[index + 3] = ink * (0.7 + 0.3 * speck) * 255
    }
  }
  context.putImageData(image, 0, 0)
}

export function Collage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    // the soft drawing, kept at half size so scaling it up blurs it a little more
    const draft = document.createElement('canvas')
    draft.width = WIDTH / 2
    draft.height = HEIGHT / 2
    const draftContext = draft.getContext('2d')
    // what has grown so far, as a mask over the finished print
    const mask = document.createElement('canvas')
    mask.width = WIDTH / 2
    mask.height = HEIGHT / 2
    const maskContext = mask.getContext('2d')
    if (!draftContext || !maskContext) return
    draftContext.scale(0.5, 0.5)
    sketch(draftContext)
    maskContext.scale(0.5, 0.5)
    maskContext.lineCap = 'round'
    maskContext.lineJoin = 'round'
    maskContext.strokeStyle = maskContext.fillStyle = maskContext.shadowColor = '#000'
    maskContext.shadowBlur = 14
    maskContext.lineWidth = 64

    const printed = document.createElement('canvas')
    let grown = 0 // 0 nothing, 1 everything

    const show = () => {
      context.clearRect(0, 0, canvas.width, canvas.height)
      if (grown <= 0) return
      context.globalCompositeOperation = 'source-over'
      context.drawImage(printed, 0, 0)
      if (grown >= 1) return
      maskContext.clearRect(0, 0, WIDTH, HEIGHT)
      for (const stem of STEMS) {
        const reached = (grown - stem.starts) / stem.spans
        if (reached <= 0) continue
        line(maskContext, stem.spine.slice(0, Math.max(2, Math.ceil(Math.min(reached, 1) * stem.spine.length))))
      }
      for (const head of HEADS) {
        const opened = Math.min((grown - head.starts) / OPENS, 1)
        if (opened <= 0) continue
        const reach = Math.hypot(head.at[0] - head.node[0], head.at[1] - head.node[1]) + Math.max(head.rx, head.ry) + 60
        maskContext.beginPath()
        maskContext.arc(head.node[0], head.node[1], reach * (1 - (1 - opened) ** 3), 0, Math.PI * 2)
        maskContext.fill()
      }
      context.globalCompositeOperation = 'destination-in'
      context.drawImage(mask, 0, 0, canvas.width, canvas.height)
    }

    const fit = () => {
      const width = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2))
      if (!width || width === canvas.width) return
      const height = Math.round((width * HEIGHT) / WIDTH)
      canvas.width = width
      canvas.height = height
      print(draft, printed, width, height)
      show()
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(canvas)

    let frame = 0
    let cancelled = false
    const grow = () => {
      if (cancelled) return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        grown = 1
        show()
        return
      }
      const began = performance.now()
      const tick = (now: number) => {
        const elapsed = Math.min((now - began) / 1000 / GROWTH, 1)
        grown = 1 - (1 - elapsed) ** 2 // quick off the root, slowing as it fills out
        show()
        if (elapsed < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }
    // wait for the intro text to finish before growing
    const intro = Array.from(document.querySelectorAll('.intro-line')).flatMap((element) => element.getAnimations())
    Promise.allSettled(intro.map((animation) => animation.finished)).then(grow)

    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return (
    <div className="collage" aria-hidden>
      <svg className="collage-defs" width="0" height="0">
        {/* turns the photo into a worn print: grey, dim, ragged at the edges, grainy and mottled */}
        <filter id="collage-paper" x="-4%" y="-4%" width="108%" height="108%" colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceGraphic" type="saturate" values="0" result="grey" />
          <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="3" result="warp" />
          <feDisplacementMap in="grey" in2="warp" scale="9" xChannelSelector="R" yChannelSelector="G" result="worn" />
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="8" />
          <feColorMatrix type="matrix" values="0.42 0.42 0.42 0 -0.08  0.42 0.42 0.42 0 -0.08  0.42 0.42 0.42 0 -0.08  0 0 0 0 1" result="grain" />
          <feTurbulence type="fractalNoise" baseFrequency="0.007" numOctaves="2" seed="21" />
          <feColorMatrix type="matrix" values="0.9 0.9 0 0 0.2  0.9 0.9 0 0 0.2  0.9 0.9 0 0 0.2  0 0 0 0 1" result="mottle" />
          <feBlend in="worn" in2="grain" mode="multiply" result="grainy" />
          <feBlend in="grainy" in2="mottle" mode="multiply" result="stained" />
          <feComposite in="stained" in2="worn" operator="in" />
        </filter>
      </svg>
      <div className="collage-card">
        {/* placeholder until the photo arrives: swap for an <img className="collage-photo"> */}
        <div className="collage-photo" />
      </div>
      <canvas ref={canvasRef} className="collage-ink" />
    </div>
  )
}
