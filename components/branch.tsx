import type { CSSProperties } from 'react'

// A sketched branch in the background, growing leftward (laid out left-to-right
// and mirrored in CSS). Everything is a thin pencil line: stems are a few loose
// strokes that never quite agree, heads are filaments ending in outlined
// florets, with the construction ellipses left in. Each stroke draws itself
// once the intro text has settled (see .branch in globals.css): stems from the
// root, branches as their parent's tip passes, heads as their stem arrives.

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

// two long stems enter as a pair; the rest branch off them
const upper: Curve = [[-30, 235], [260, 330], [560, 520], [930, 335]]
const lower: Curve = [[-30, 262], [300, 400], [700, 560], [1010, 515]]
const middle = from(along(lower, 0.28), [180, 90], [720, 640], [905, 705])
const diagonal = from(along(upper, 0.3), [160, 190], [820, 1000], [1105, 1085])
const drop = from(along(diagonal, 0.45), [40, 130], [610, 1130], [575, 1240])
const tail = from(along(diagonal, 0.62), [60, 110], [930, 1190], [955, 1262])

// starts and spans are fractions of the whole growth
const STEMS = [
  { curve: upper, strands: 3, starts: 0, spans: 0.55 },
  { curve: lower, strands: 2, starts: 0, spans: 0.52 },
  { curve: middle, strands: 2, starts: 0.15, spans: 0.33 },
  { curve: diagonal, strands: 3, starts: 0.17, spans: 0.5 },
  { curve: drop, strands: 2, starts: 0.4, spans: 0.26 },
  { curve: tail, strands: 2, starts: 0.48, spans: 0.24 },
]

// flower heads: where the filaments start, where the head sits, its size, florets, and when it opens
const HEADS: { node: Point; at: Point; rx: number; ry: number; florets: number; starts: number }[] = [
  { node: [930, 335], at: [1030, 185], rx: 105, ry: 105, florets: 19, starts: 0.52 },
  { node: [1010, 515], at: [1090, 455], rx: 65, ry: 60, florets: 8, starts: 0.5 },
  { node: [905, 705], at: [985, 790], rx: 145, ry: 135, florets: 28, starts: 0.46 },
  { node: [575, 1240], at: [670, 1285], rx: 200, ry: 48, florets: 17, starts: 0.64 },
  { node: [1000, 625], at: [1095, 640], rx: 60, ry: 50, florets: 6, starts: 0.56 },
  { node: [1105, 1085], at: [1135, 1125], rx: 45, ry: 40, florets: 6, starts: 0.66 },
  { node: [955, 1262], at: [990, 1300], rx: 48, ry: 30, florets: 6, starts: 0.7 },
]

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296
}

type Stroke = { d: string; starts: number; spans: number; faint?: boolean }

const path = (points: Point[]) => points.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')

function draw(): Stroke[] {
  const random = seeded(11)
  const strokes: Stroke[] = []

  // a loop drawn by hand: not quite round, and overshooting where it closes
  const loop = (x: number, y: number, major: number, minor: number, tilt: number): Point[] => {
    const phase = random() * 6
    const begin = random() * 6
    const points: Point[] = []
    for (let step = 0; step <= 26; step++) {
      const angle = begin + (step / 26) * Math.PI * 2.18
      const give = 1 + 0.1 * Math.sin(angle * 2 + phase) + (step / 26) * 0.07
      const [alongX, alongY] = [Math.cos(angle) * major * give, Math.sin(angle) * minor * give]
      points.push([x + alongX * Math.cos(tilt) - alongY * Math.sin(tilt), y + alongX * Math.sin(tilt) + alongY * Math.cos(tilt)])
    }
    return points
  }

  for (const { curve, strands, starts, spans } of STEMS) {
    const phase = random() * 6
    for (let strand = 0; strand < strands; strand++) {
      const lane = (strand - (strands - 1) / 2) * 15
      // each strand is gone over twice, and the second pass wanders off the first
      for (let pass = 0; pass < 2; pass++) {
        const drift = random() * 6
        const points: Point[] = []
        for (let step = 0; step <= 70; step++) {
          const t = step / 70
          const [x, y] = along(curve, t)
          const [nextX, nextY] = along(curve, t + 0.01)
          const length = Math.hypot(nextX - x, nextY - y) || 1
          const offset = lane * (0.55 + 0.45 * Math.sin(t * 9 + phase + strand)) + Math.sin(t * 17 + drift) * (1.5 + pass * 2.5) + Math.sin(t * 41 + drift * 2) * 0.8
          points.push([x - ((nextY - y) / length) * offset, y + ((nextX - x) / length) * offset])
        }
        strokes.push({ d: path(points), starts: starts + pass * 0.02, spans, faint: pass === 1 })
      }
    }
    // a ring where the branch leaves its parent
    if (starts > 0) strokes.push({ d: path(loop(curve[0][0], curve[0][1], 11, 6, random() * 3)), starts, spans: 0.06, faint: true })
  }

  for (const head of HEADS) {
    // construction first: the ellipse the head is fitted into, and the ring at its node
    strokes.push({ d: path(loop(head.at[0], head.at[1], head.rx + 14, head.ry + 14, 0)), starts: head.starts - 0.04, spans: 0.2, faint: true })
    strokes.push({ d: path(loop(head.node[0], head.node[1], 10, 7, random() * 3)), starts: head.starts, spans: 0.05 })
    for (let floret = 0; floret < head.florets; floret++) {
      const angle = random() * Math.PI * 2
      const reach = Math.sqrt(0.08 + random() * 0.92)
      const x = head.at[0] + Math.cos(angle) * head.rx * reach
      const y = head.at[1] + Math.sin(angle) * head.ry * reach
      const starts = head.starts + random() * 0.1
      // a filament from the node out to the floret, bowed a little
      const bow = (random() - 0.5) * 60
      const points: Point[] = []
      for (let step = 0; step <= 12; step++) {
        const t = step / 12
        const lift = Math.sin(t * Math.PI) * bow
        points.push([head.node[0] + (x - head.node[0]) * t + lift, head.node[1] + (y - head.node[1]) * t - lift * 0.4])
      }
      strokes.push({ d: path(points), starts, spans: 0.14 })
      const size = 9 + random() * 13
      const tilt = Math.atan2(y - head.node[1], x - head.node[0])
      strokes.push({ d: path(loop(x, y, size * 1.25, size * 0.8, tilt)), starts: starts + 0.13, spans: 0.08 })
      if (random() < 0.4) strokes.push({ d: path(loop(x, y, size * 0.55, size * 0.35, tilt + 0.4)), starts: starts + 0.17, spans: 0.06, faint: true })
    }
  }
  return strokes
}

const STROKES = draw()

export function Branch() {
  return (
    <svg className="branch" viewBox="0 0 1200 1350" aria-hidden>
      {STROKES.map((stroke, index) => (
        <path
          key={index}
          d={stroke.d}
          pathLength={1}
          className={stroke.faint ? 'branch-faint' : undefined}
          style={{ '--starts': stroke.starts.toFixed(3), '--spans': stroke.spans.toFixed(3) } as CSSProperties}
        />
      ))}
    </svg>
  )
}
