import { along, from, pencil, type Curve, type Head, type Point, type Stroke } from '@/components/sketch'

// Grows a new branch from a random stream: always two long stems entering as a
// pair, a diagonal off the upper one, and optional offshoots, each ending in a
// flower head, with a few leaves and buds along the way. The ranges keep every
// variant inside the same footprint (a 1200 x 1350 box, laid out
// left-to-right and mirrored in CSS) and heads apart from each other; a plan
// that breaks those rules is thrown away and grown again.

type Stem = { curve: Curve; strands: number; starts: number; spans: number; offshoot: boolean }
type Leaf = { base: Point; angle: number; length: number; width: number; starts: number }
type Bud = { start: Point; end: Point; starts: number }
type Plan = { stems: Stem[]; heads: Head[]; leaves: Leaf[]; buds: Bud[] }

const WIDTH = 1200
const HEIGHT = 1350

const direction = (curve: Curve, t: number) => {
  const [ax, ay] = along(curve, Math.max(t - 0.01, 0))
  const [bx, by] = along(curve, Math.min(t + 0.01, 1))
  return Math.atan2(by - ay, bx - ax)
}
const step = ([x, y]: Point, angle: number, distance: number): Point => [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance]
// how far an ellipse reaches toward a direction (ignoring its tilt, which stays small)
const reach = ({ rx, ry }: Head, angle: number) => (rx * ry) / Math.hypot(ry * Math.cos(angle), rx * Math.sin(angle))

function plan(random: () => number, strict: boolean): Plan | null {
  const range = (low: number, high: number) => low + random() * (high - low)
  const chance = (odds: number) => random() < odds

  const stems: Stem[] = []
  const heads: Head[] = []
  const grow = (curve: Curve, strands: number, starts: number, spans: number, offshoot = true) => {
    const stem = { curve, strands, starts, spans, offshoot }
    stems.push(stem)
    return stem
  }
  // where along a parent an offshoot leaves, and when the pencil gets there
  const off = (parent: Stem, t: number) => ({ point: along(parent.curve, t), starts: parent.starts + parent.spans * t })
  // a head at a stem's tip, set out past the node roughly the way the stem was heading
  const flower = (stem: Stem, size: { rx: number; ry: number; tilt?: number }, lean = range(-0.5, 0.5), distance = range(0.8, 1.5)) => {
    const node = stem.curve[3]
    const at = step(node, direction(stem.curve, 1) + lean, Math.max(size.rx, size.ry) * distance)
    const florets = Math.max(5, Math.round((3 + (size.rx * size.ry) / 800) * range(0.85, 1.15)))
    heads.push({ node, at, ...size, florets, starts: stem.starts + stem.spans - 0.02 + range(-0.02, 0.03), bloom: range(0.85, 1.15) })
  }
  const round = (low: number, high: number) => {
    const rx = range(low, high)
    return { rx, ry: rx * range(0.82, 1.05), tilt: range(-0.35, 0.35) }
  }

  // the pair
  const entry = range(205, 290)
  const upperEnd: Point = [range(850, 990), entry + range(50, 170)]
  const lowerEnd: Point = [range(950, 1060), upperEnd[1] + range(150, 230)]
  const upper = grow([[-30, entry - 14], [range(220, 320), entry + range(60, 130)], [range(500, 640), upperEnd[1] + range(70, 200)], upperEnd], chance(0.6) ? 3 : 2, 0, range(0.5, 0.58), false)
  const lower = grow([[-30, entry + 14], [range(260, 360), entry + range(120, 190)], [range(640, 780), lowerEnd[1] + range(10, 80)], lowerEnd], 2, 0, range(0.48, 0.56), false)

  // the long diagonal off the upper stem, and what comes off it
  const diagonalOff = off(upper, range(0.24, 0.36))
  const diagonalEnd: Point = [range(1000, 1120), range(980, 1110)]
  const diagonal = grow(from(diagonalOff.point, [range(130, 200), range(150, 230)], [diagonalEnd[0] - range(230, 330), diagonalEnd[1] - range(40, 120)], diagonalEnd), chance(0.5) ? 3 : 2, diagonalOff.starts, range(0.44, 0.52))
  // the flat spray at the bottom anchors the drawing: always there when the middle stem isn't
  const withMiddle = chance(0.8)
  const withDrop = !withMiddle || chance(0.88)
  const withTail = !withDrop || chance(0.7)
  const drop = withDrop ? (() => {
    const fork = off(diagonal, range(0.38, 0.52))
    const end: Point = [range(500, 680), range(1180, 1250)]
    return grow(from(fork.point, [range(20, 60), range(110, 160)], [end[0] + range(10, 60), end[1] - range(80, 130)], end), 2, fork.starts, range(0.24, 0.3))
  })() : null
  const tail = withTail ? (() => {
    const fork = off(diagonal, range(0.58, 0.7))
    const end: Point = [range(900, 1010), range(1200, 1270)]
    return grow(from(fork.point, [range(40, 80), range(90, 130)], [end[0] - range(0, 50), end[1] - range(50, 100)], end), 2, fork.starts, range(0.2, 0.26))
  })() : null

  // a middle stem off the lower one, most of the time
  const middle = withMiddle ? (() => {
    const fork = off(lower, range(0.22, 0.34))
    const end: Point = [range(860, 960), range(660, 770)]
    return grow(from(fork.point, [range(150, 210), range(60, 120)], [end[0] - range(130, 230), end[1] - range(30, 100)], end), 2, fork.starts, range(0.3, 0.36))
  })() : null

  // sometimes a short twig near the end of a main stem, angled down
  const twig = chance(0.6) ? (() => {
    const parent = chance(0.5) ? upper : lower
    const t = range(0.62, 0.8)
    const fork = off(parent, t)
    const angle = direction(parent.curve, t) + range(0.55, 0.95)
    const length = range(110, 170)
    const end = step(fork.point, angle, length)
    return grow(from(fork.point, [Math.cos(angle - 0.25) * length * 0.4, Math.sin(angle - 0.25) * length * 0.4], step(fork.point, angle + 0.1, length * 0.7), end), 1, fork.starts, range(0.12, 0.16))
  })() : null

  // heads: one or two large, the rest medium and small, and a flat spray at the bottom of the drop
  if (middle) {
    flower(middle, round(125, 150))
    flower(upper, chance(0.5) ? round(95, 125) : round(70, 95))
  } else {
    flower(upper, round(110, 140))
  }
  flower(lower, round(55, 75))
  flower(diagonal, round(40, 55))
  if (drop) {
    const rx = range(150, 200)
    heads.push({ node: drop.curve[3], at: [drop.curve[3][0] + range(60, 110), drop.curve[3][1] + range(25, 50)], rx, ry: range(40, 60), tilt: range(-0.12, 0.12), florets: Math.round(range(14, 19)), starts: drop.starts + drop.spans - 0.02, bloom: range(0.85, 1.1) })
  }
  if (tail) {
    const rx = range(40, 55)
    flower(tail, { rx, ry: rx * range(0.6, 0.9), tilt: range(-0.2, 0.2) }, range(-0.3, 0.3), range(0.8, 1.2))
  }
  if (twig) flower(twig, round(42, 62))

  // every head inside the footprint (pulled back in if it pokes out; its node stays put) and clear of the others
  for (const head of heads) {
    const [across, down] = [head.rx + 14, head.ry + 14]
    head.at = [Math.min(Math.max(head.at[0], 280 + across), WIDTH - range(40, 110) - across), Math.min(Math.max(head.at[1], 30 + down), HEIGHT - 10 - down)]
  }
  for (let a = 0; strict && a < heads.length; a++) {
    for (let b = a + 1; b < heads.length; b++) {
      const [first, second] = [heads[a], heads[b]]
      const angle = Math.atan2(second.at[1] - first.at[1], second.at[0] - first.at[0])
      const gap = Math.hypot(second.at[0] - first.at[0], second.at[1] - first.at[1])
      if (gap < 0.95 * (reach(first, angle) + reach(second, angle) + 28) + 8) return null
    }
  }
  const clear = (point: Point, margin: number) => heads.every((head) => Math.hypot(point[0] - head.at[0], point[1] - head.at[1]) > Math.max(head.rx, head.ry) + margin)

  // a few leaves and buds along the stems, off whichever side has room
  const leaves: Leaf[] = []
  const buds: Bud[] = []
  for (const stem of stems) {
    if (stem.strands < 2) continue
    const count = stem.offshoot ? (chance(0.45) ? 1 : 0) : chance(0.5) ? 2 : chance(0.6) ? 1 : 0
    let side = chance(0.5) ? 1 : -1
    for (let index = 0; index < count && leaves.length < 5; index++) {
      const t = range(0.25, 0.8)
      const base = along(stem.curve, t)
      const angle = direction(stem.curve, t) + side * range(0.55, 1)
      const length = range(60, 95)
      side = -side
      if (!clear(step(base, angle, length), 30)) continue
      leaves.push({ base, angle, length, width: length * range(0.2, 0.27), starts: stem.starts + stem.spans * t + 0.01 })
    }
  }
  const budCount = Math.round(range(1, 3.4))
  for (let index = 0; index < budCount; index++) {
    const stem = stems[Math.floor(random() * stems.length)]
    const t = range(0.3, 0.85)
    const start = along(stem.curve, t)
    const end = step(start, direction(stem.curve, t) + (chance(0.5) ? 1 : -1) * range(0.6, 1.1), range(40, 70))
    if (!clear(end, 25)) continue
    buds.push({ start, end, starts: stem.starts + stem.spans * t + 0.01 })
  }

  return { stems, heads, leaves, buds }
}

export function growBranch(random: () => number): Stroke[] {
  let grown: Plan | null = null
  for (let attempt = 0; attempt < 80 && !grown; attempt++) grown = plan(random, true)
  // a plan passes within a few tries in practice; if one never does, keep the last without the checks rather than draw nothing
  grown ??= plan(random, false) as Plan

  const { stem, joint, head, leaf, bud } = pencil(random)
  const strokes = [
    ...grown.stems.flatMap(({ curve, strands, starts, spans, offshoot }) => [...stem(curve, strands, starts, spans), ...(offshoot ? [joint(curve[0], starts)] : [])]),
    ...grown.heads.flatMap(head),
    ...grown.leaves.flatMap(({ base, angle, length, width, starts }) => leaf(base, angle, length, width, starts)),
    ...grown.buds.flatMap(({ start, end, starts }) => bud(start, end, starts)),
  ]
  // stretch or squeeze the timeline so every branch takes as long to draw as the last
  const end = Math.max(...strokes.map((stroke) => stroke.starts + stroke.spans))
  return strokes.map((stroke) => ({ ...stroke, starts: Math.max(stroke.starts, 0) / end, spans: stroke.spans / end }))
}
