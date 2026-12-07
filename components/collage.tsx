'use client'

import { useEffect, useRef } from 'react'

// A pinned photo with pink halftone flowers thrown across it. The flowers are
// drawn soft (stems, filaments, petal blobs), then pushed through a 45° dot
// screen so they print as rows of dots that swell into solid ink where the
// drawing is dense. Static: drawn once, and again when the box changes size.

const WIDTH = 1200
const HEIGHT = 1350
const INK = [255, 20, 140]
const SCREEN = 13 // dot pitch, in drawing units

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

// two long stems enter from the left as a pair; the rest branch off them
const upper: Curve = [[-30, 235], [260, 330], [560, 520], [930, 335]]
const lower: Curve = [[-30, 262], [300, 400], [700, 560], [1230, 500]]
const middle = from(along(lower, 0.28), [180, 90], [720, 640], [905, 705])
const diagonal = from(along(upper, 0.3), [160, 190], [820, 1000], [1230, 1110])
const drop = from(along(diagonal, 0.45), [40, 130], [610, 1130], [575, 1240])
const tail = from(along(diagonal, 0.62), [60, 110], [930, 1250], [985, 1370])

const STEMS: { curve: Curve; strands: number; weight: number }[] = [
  { curve: upper, strands: 3, weight: 1 },
  { curve: lower, strands: 2, weight: 0.9 },
  { curve: middle, strands: 2, weight: 0.8 },
  { curve: diagonal, strands: 3, weight: 1 },
  { curve: drop, strands: 2, weight: 0.75 },
  { curve: tail, strands: 2, weight: 0.75 },
]

// flower heads: where the filaments start, where the head sits, and its size
const HEADS: { node: Point; at: Point; rx: number; ry: number; petals: number }[] = [
  { node: [930, 335], at: [1085, 175], rx: 120, ry: 105, petals: 40 },
  { node: [1085, 505], at: [1175, 440], rx: 80, ry: 70, petals: 14 },
  { node: [905, 705], at: [990, 790], rx: 150, ry: 135, petals: 64 },
  { node: [575, 1240], at: [670, 1285], rx: 200, ry: 48, petals: 40 },
  { node: [1010, 610], at: [1120, 650], rx: 70, ry: 60, petals: 12 },
]

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296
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
      context.beginPath()
      points.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)))
      context.stroke()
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

  for (const { curve, strands, weight } of STEMS) {
    const phase = random() * 6
    for (let strand = 0; strand < strands; strand++) {
      const lane = (strand - (strands - 1) / 2) * 15
      const points: Point[] = []
      for (let step = 0; step <= 70; step++) {
        const t = step / 70
        const [x, y] = along(curve, t)
        const [nextX, nextY] = along(curve, t + 0.01)
        const length = Math.hypot(nextX - x, nextY - y) || 1
        // strands drift apart and back together along the stem, like a loose twist
        const offset = lane * (0.55 + 0.45 * Math.sin(t * 9 + phase + strand)) + Math.sin(t * 23 + strand * 2) * 2
        points.push([x - ((nextY - y) / length) * offset, y + ((nextX - x) / length) * offset])
      }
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

  // stems fade in from the left edge rather than starting as a cut
  const fade = context.createLinearGradient(0, 0, 170, 0)
  fade.addColorStop(0, 'rgba(0,0,0,0)')
  fade.addColorStop(1, 'rgba(0,0,0,1)')
  context.globalAlpha = 1
  context.globalCompositeOperation = 'destination-in'
  context.fillStyle = fade
  context.fillRect(0, 0, WIDTH, HEIGHT)
  // and the bottom head thins out before the edge of the drawing
  const foot = context.createLinearGradient(0, HEIGHT - 70, 0, HEIGHT)
  foot.addColorStop(0, 'rgba(0,0,0,1)')
  foot.addColorStop(1, 'rgba(0,0,0,0)')
  context.fillStyle = foot
  context.fillRect(0, 0, WIDTH, HEIGHT)
  context.globalCompositeOperation = 'source-over'
}

export function Collage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // the soft drawing, kept at half size so scaling it up blurs it a little more
    const draft = document.createElement('canvas')
    draft.width = WIDTH / 2
    draft.height = HEIGHT / 2
    const draftContext = draft.getContext('2d')
    if (!draftContext) return
    draftContext.scale(0.5, 0.5)
    sketch(draftContext)

    const print = () => {
      const width = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2))
      if (!width || width === canvas.width) return
      const height = Math.round((width * HEIGHT) / WIDTH)
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) return
      context.imageSmoothingQuality = 'high'
      context.drawImage(draft, 0, 0, width, height)

      const image = context.getImageData(0, 0, width, height)
      const data = image.data
      const pitch = ((Math.PI * 2) / SCREEN) * (WIDTH / width) * Math.SQRT1_2
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const index = (y * width + x) * 4
          const tone = data[index + 3] / 255
          const threshold = 0.5 + 0.25 * (Math.cos((x + y) * pitch) + Math.cos((x - y) * pitch))
          const ink = Math.max(0, Math.min(1, (tone - threshold) * 9 + 0.5))
          data[index] = INK[0]
          data[index + 1] = INK[1]
          data[index + 2] = INK[2]
          data[index + 3] = tone < 0.02 ? 0 : ink * 255
        }
      }
      context.putImageData(image, 0, 0)
    }

    print()
    const observer = new ResizeObserver(print)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="collage" aria-hidden>
      {/* placeholder until the photo arrives: swap for an <img className="collage-photo"> */}
      <div className="collage-photo" />
      <svg className="collage-clip" viewBox="0 0 60 130">
        <mask id="collage-clip-wire">
          <path d="M44 34 V96 A19 19 0 0 1 6 96 V26 A14 14 0 0 1 34 26 V88 A9 9 0 0 1 16 88 V42" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          <path d="M44 34 V96 A19 19 0 0 1 6 96 V26 A14 14 0 0 1 34 26 V88 A9 9 0 0 1 16 88 V42" fill="none" stroke="#000" strokeWidth="2.2" strokeLinecap="round" />
        </mask>
        <rect width="60" height="130" mask="url(#collage-clip-wire)" />
      </svg>
      <canvas ref={canvasRef} className="collage-ink" />
    </div>
  )
}
