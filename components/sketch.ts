// The pencil shared by the background branch and the link hover experiments:
// loose stems gone over twice, rings at the joints, and flower heads made of
// bowed filaments ending in outlined florets, with the construction ellipse
// left in. Sizes are in `unit`s so the same hand works at any scale.

export type Point = [number, number]
export type Curve = [Point, Point, Point, Point]
// starts and spans are fractions of the whole drawing, for drawing it in order
export type Stroke = { d: string; starts: number; spans: number; faint?: boolean }
// even: fan the florets out evenly across the far side of the head, instead of scattering them through it
export type Head = { node: Point; at: Point; rx: number; ry: number; florets: number; starts: number; even?: boolean }

export const along = ([a, b, c, d]: Curve, t: number): Point => {
  const u = 1 - t
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ]
}
export const from = (start: Point, lead: Point, approach: Point, end: Point): Curve => [start, [start[0] + lead[0], start[1] + lead[1]], approach, end]

export const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296
}

const path = (points: Point[]) => points.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('')

export function pencil(random: () => number, unit = 1) {
  // a loop drawn by hand: not quite round, and overshooting where it closes
  const loop = (x: number, y: number, major: number, minor: number, tilt: number) => {
    const phase = random() * 6
    const begin = random() * 6
    const points: Point[] = []
    for (let step = 0; step <= 26; step++) {
      const angle = begin + (step / 26) * Math.PI * 2.18
      const give = 1 + 0.1 * Math.sin(angle * 2 + phase) + (step / 26) * 0.07
      const [alongX, alongY] = [Math.cos(angle) * major * give, Math.sin(angle) * minor * give]
      points.push([x + alongX * Math.cos(tilt) - alongY * Math.sin(tilt), y + alongX * Math.sin(tilt) + alongY * Math.cos(tilt)])
    }
    return path(points)
  }

  // a stem: a few strands that drift apart and back like a loose twist, each gone over twice
  const stem = (curve: Curve, strands: number, starts: number, spans: number): Stroke[] => {
    const strokes: Stroke[] = []
    const phase = random() * 6
    for (let strand = 0; strand < strands; strand++) {
      const lane = (strand - (strands - 1) / 2) * 15 * unit
      for (let pass = 0; pass < 2; pass++) {
        const drift = random() * 6
        const points: Point[] = []
        for (let step = 0; step <= 70; step++) {
          const t = step / 70
          const [x, y] = along(curve, t)
          const [nextX, nextY] = along(curve, t + 0.01)
          const length = Math.hypot(nextX - x, nextY - y) || 1
          // the second pass wanders off the first
          const offset = lane * (0.55 + 0.45 * Math.sin(t * 9 + phase + strand)) + (Math.sin(t * 17 + drift) * (1.5 + pass * 2.5) + Math.sin(t * 41 + drift * 2) * 0.8) * unit
          points.push([x - ((nextY - y) / length) * offset, y + ((nextX - x) / length) * offset])
        }
        strokes.push({ d: path(points), starts: starts + pass * 0.02, spans, faint: pass === 1 })
      }
    }
    return strokes
  }

  // the ring where a branch leaves its parent
  const joint = ([x, y]: Point, starts: number): Stroke => ({ d: loop(x, y, 11 * unit, 6 * unit, random() * 3), starts, spans: 0.06, faint: true })

  const head = ({ node, at, rx, ry, florets, starts: opens, even }: Head): Stroke[] => {
    const facing = Math.atan2(at[1] - node[1], at[0] - node[0])
    // construction first: the ellipse the head is fitted into, and the ring at its node
    const strokes: Stroke[] = [
      { d: loop(at[0], at[1], rx + 14 * unit, ry + 14 * unit, 0), starts: opens - 0.04, spans: 0.2, faint: true },
      { d: loop(node[0], node[1], 10 * unit, 7 * unit, random() * 3), starts: opens, spans: 0.05 },
    ]
    for (let floret = 0; floret < florets; floret++) {
      const angle = even ? facing + (florets > 1 ? floret / (florets - 1) - 0.5 : 0) * 3.3 + (random() - 0.5) * 0.12 : random() * Math.PI * 2
      const reach = even ? 0.86 + random() * 0.14 : Math.sqrt(0.08 + random() * 0.92)
      const x = at[0] + Math.cos(angle) * rx * reach
      const y = at[1] + Math.sin(angle) * ry * reach
      const starts = opens + (even ? Math.abs(floret - (florets - 1) / 2) * 0.03 : random() * 0.1)
      // a filament from the node out to the floret, bowed a little
      const bow = (random() - 0.5) * (even ? 14 : 60) * unit
      const points: Point[] = []
      for (let step = 0; step <= 12; step++) {
        const t = step / 12
        const lift = Math.sin(t * Math.PI) * bow
        points.push([node[0] + (x - node[0]) * t + lift, node[1] + (y - node[1]) * t - lift * 0.4])
      }
      strokes.push({ d: path(points), starts, spans: 0.14 })
      const size = (even ? 9 + random() * 4 : 9 + random() * 13) * unit
      const tilt = Math.atan2(y - node[1], x - node[0])
      strokes.push({ d: loop(x, y, size * 1.25, size * 0.8, tilt), starts: starts + 0.13, spans: 0.08 })
      if (!even && random() < 0.4) strokes.push({ d: loop(x, y, size * 0.55, size * 0.35, tilt + 0.4), starts: starts + 0.17, spans: 0.06, faint: true })
    }
    return strokes
  }

  // a bud: one short filament with a floret on the end
  const bud = (start: Point, end: Point, starts: number): Stroke[] => {
    const bow = (random() - 0.5) * 10 * unit
    const points: Point[] = []
    for (let step = 0; step <= 8; step++) {
      const t = step / 8
      const lift = Math.sin(t * Math.PI) * bow
      points.push([start[0] + (end[0] - start[0]) * t + lift, start[1] + (end[1] - start[1]) * t - lift * 0.4])
    }
    const size = (8 + random() * 3) * unit
    return [
      { d: path(points), starts, spans: 0.1 },
      { d: loop(end[0], end[1], size * 1.25, size * 0.8, Math.atan2(end[1] - start[1], end[0] - start[0])), starts: starts + 0.09, spans: 0.08 },
    ]
  }

  return { loop, stem, joint, head, bud }
}
