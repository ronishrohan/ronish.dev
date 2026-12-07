'use client'

import { useEffect, useRef } from 'react'
import type P5 from 'p5'

// Life-drawing studies of cats along the bottom edge, drawn with p5 in chalk.
// Each study is built the way a figure drawing is: faint construction first
// (ovals for head, chest and hips, a line of action, stick limbs), then the
// contour found over it with a firm stroke and a couple of looser searching
// ones, then a little hatching on the shadow side. Nothing moves.

type Point = [number, number]
type Oval = [cx: number, cy: number, rx: number, ry: number, tilt: number]
type Study = {
  width: number
  ground: number
  ovals: Oval[]
  guides: string[] // line of action, stick limbs, head axes
  heavy: string[] // contour on the weighted, shadow side
  contour: string[]
  detail: string[] // ears, closed eyes, whiskers, toes
  shade: string[] // edges that get hatching hanging off them
}

const CHALK: [number, number, number] = [239, 238, 236]

// chest down, rump up, forelegs reaching forward; facing left
const STRETCH: Study = {
  width: 300,
  ground: 178,
  ovals: [
    [215, 90, 34, 30, 0.2],
    [122, 134, 38, 25, -0.45],
    [62, 140, 19, 17, 0],
  ],
  guides: [
    'M262 18 C262 60 240 62 200 72 C150 86 110 116 60 128',
    'M222 100 L202 138 L230 158 L214 178',
    'M112 150 L60 166 L18 172',
    'M46 138 L80 142',
    'M62 124 L62 156',
  ],
  heavy: [
    'M70 120 C92 116 112 108 134 98 C160 84 186 68 214 62 C230 59 244 64 250 76',
    'M16 176 L96 177 C112 176 128 168 146 156',
    'M146 156 C162 146 180 130 200 120',
  ],
  contour: [
    'M250 76 C256 96 254 118 244 138 C238 150 236 164 236 176 L210 178',
    'M200 120 C196 134 200 146 214 156 C216 164 214 172 212 176',
    'M92 148 C72 156 46 162 20 164 C12 164 10 172 16 176',
    'M84 152 C64 162 44 168 26 170',
    'M70 120 C64 118 56 120 50 126',
    'M50 126 C42 132 38 142 44 150 C50 156 62 158 72 154',
    'M72 154 C80 152 88 150 92 148',
    'M246 68 C262 58 274 40 270 20 C268 10 261 10 260 18',
    'M240 62 C254 52 264 38 262 22',
  ],
  detail: [
    'M58 122 L54 106 L68 118',
    'M72 119 L78 106 L84 120',
    'M51 138 L58 136',
    'M40 144 L44 146',
    'M44 148 C34 150 26 150 18 148',
    'M45 151 C36 155 30 157 22 158',
    'M24 166 L22 174',
    'M30 166 L29 174',
    'M222 172 L220 178',
  ],
  shade: ['M150 152 C164 142 180 128 198 120', 'M242 108 C247 122 245 134 240 146', 'M96 146 C104 150 114 152 124 150'],
}

// sitting, one foreleg lifted to the mouth; facing left
const GROOM: Study = {
  width: 220,
  ground: 204,
  ovals: [
    [122, 156, 46, 44, 0],
    [88, 108, 29, 37, 0.35],
    [64, 58, 21, 19, -0.3],
  ],
  guides: [
    'M70 34 C104 54 150 96 160 150 C164 176 158 194 148 204',
    'M70 112 L62 160 L60 202',
    'M76 100 L46 116 L42 74',
    'M50 48 L80 66',
    'M72 42 L56 76',
  ],
  heavy: [
    'M84 46 C100 58 118 78 136 100 C152 120 164 144 164 168 C164 184 158 196 150 204',
    'M150 204 L88 204',
    'M82 112 C68 124 48 130 36 116 C30 104 32 86 38 72',
  ],
  contour: [
    'M104 126 C128 114 158 130 160 164',
    'M134 204 C120 196 102 196 92 198 C86 199 86 204 90 204',
    'M58 92 C54 116 58 150 54 190 C53 198 54 203 60 204 L76 204 C80 200 76 194 74 190 C76 160 78 140 84 126',
    'M72 96 C60 104 48 112 42 104 C38 94 38 82 44 72',
    'M38 72 C38 64 46 64 46 72',
    'M84 46 C80 36 70 32 62 36',
    'M62 36 C52 40 44 52 44 62 C44 68 48 72 52 72',
    'M52 72 C60 78 70 78 78 72 C84 66 86 56 84 46',
    'M156 198 C178 206 198 204 212 194 C218 188 214 182 208 186',
    'M160 190 C176 196 192 194 204 186',
  ],
  detail: [
    'M60 37 L56 20 L72 33',
    'M76 36 L86 22 L88 44',
    'M56 52 C59 56 64 56 67 53',
    'M50 66 C42 66 34 62 28 56',
    'M50 69 C42 72 36 72 28 70',
    'M46 70 L43 75',
    'M62 198 L62 204',
    'M68 198 L68 204',
  ],
  shade: ['M60 96 C56 112 58 132 56 152', 'M150 150 C158 166 156 186 148 198', 'M70 78 C74 82 80 82 84 78'],
}

// curled into a round, head tucked on the forepaws, tail wrapped to the nose
const CURL: Study = {
  width: 230,
  ground: 126,
  ovals: [
    [112, 76, 92, 46, 0],
    [160, 74, 38, 34, 0],
    [60, 92, 25, 22, 0.3],
  ],
  guides: ['M64 96 C40 60 80 22 130 26 C180 30 212 64 196 96 C184 118 140 124 104 116', 'M38 84 L84 100', 'M70 72 L50 112'],
  heavy: ['M30 70 C40 44 78 26 122 26 C166 26 204 46 206 78 C207 98 192 114 166 120', 'M166 120 C130 128 80 128 48 120 C34 116 26 106 24 94'],
  contour: [
    'M24 94 C22 82 28 72 38 70 C50 64 70 66 82 78 C92 88 90 106 78 114 C64 122 40 118 30 106',
    'M204 84 C204 110 160 122 116 118 C100 116 90 112 88 106',
    'M194 88 C190 104 152 112 118 108',
    'M150 44 C178 50 190 74 182 98',
    'M92 38 C78 46 72 58 76 70',
    'M92 118 C98 110 112 110 118 118',
  ],
  detail: [
    'M40 70 L38 54 L54 66',
    'M68 68 L78 56 L84 78',
    'M42 92 C46 96 52 96 55 92',
    'M64 90 C68 94 74 93 77 89',
    'M56 102 L60 104 L57 107',
    'M48 106 C38 108 28 112 18 118',
    'M50 110 C42 114 36 120 30 126',
  ],
  shade: ['M60 122 C100 128 140 126 168 118', 'M120 106 C140 108 164 104 182 94', 'M100 44 C120 38 142 38 158 46'],
}

// points along an SVG path, evenly spaced
function sample(d: string, step = 1.6): Point[] {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', d)
  const length = path.getTotalLength()
  const count = Math.max(2, Math.ceil(length / step))
  const points: Point[] = []
  for (let i = 0; i <= count; i++) {
    const at = path.getPointAtLength((length * i) / count)
    points.push([at.x, at.y])
  }
  return points
}

export function Cats() {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const parent = host.current
    if (!parent) return
    let cancelled = false
    let instance: P5 | undefined

    import('p5').then(({ default: P5Constructor }) => {
      if (cancelled) return

      instance = new P5Constructor((p: P5) => {
        // one chalk stroke: wobbly, uneven pressure, thin at both ends
        const stroke = (points: Point[], weight: number, alpha: number, wobble: number) => {
          const seed = p.random(1000)
          let prev: Point | undefined
          for (let i = 0; i < points.length; i++) {
            const t = i / (points.length - 1)
            const here: Point = [
              points[i][0] + (p.noise(seed, i * 0.06) - 0.5) * 2 * wobble,
              points[i][1] + (p.noise(seed + 31, i * 0.06) - 0.5) * 2 * wobble,
            ]
            if (prev && p.noise(seed + 5, i * 0.3) > 0.2) {
              const taper = Math.min(1, t * 6, (1 - t) * 6)
              const pressure = 0.5 + 0.8 * p.noise(seed + 77, i * 0.04)
              p.strokeWeight(weight * pressure * (0.35 + 0.65 * taper))
              p.stroke(CHALK[0], CHALK[1], CHALK[2], alpha * (0.55 + 0.45 * pressure))
              p.line(prev[0], prev[1], here[0], here[1])
            }
            prev = here
          }
        }

        // a contour, found: one firm stroke, then looser ones that start and stop short of it
        const find = (d: string, weight: number, alpha: number) => {
          const points = sample(d)
          stroke(points, weight, alpha, 0.7)
          for (let pass = 0; pass < 2; pass++) {
            const from = Math.floor(points.length * p.random(0, 0.14))
            const to = Math.ceil(points.length * p.random(0.84, 1))
            if (to - from > 4) stroke(points.slice(from, to), weight * 0.7, alpha * 0.34, 2.1)
          }
        }

        // a construction oval, gone round a little more than once
        const oval = ([cx, cy, rx, ry, tilt]: Oval) => {
          for (let pass = 0; pass < 2; pass++) {
            const start = p.random(p.TWO_PI)
            const grow = 1 + p.random(-0.04, 0.05)
            const points: Point[] = []
            for (let a = 0; a <= p.TWO_PI * 1.12; a += 0.09) {
              const x = Math.cos(start + a) * rx * grow
              const y = Math.sin(start + a) * ry * grow
              points.push([cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)])
            }
            stroke(points, 0.8, 76, 1.1)
          }
        }

        // parallel hatching hanging off an edge, on the shadow side
        const shade = (d: string) => {
          const points = sample(d, 3.4)
          for (const [x, y] of points) {
            if (p.random() < 0.2) continue
            const reach = p.random(5, 10)
            stroke([
              [x, y],
              [x + reach * 0.3, y + reach * 0.5],
              [x + reach * 0.6, y + reach],
            ], 0.85, 92, 0.3)
          }
        }

        const study = (cat: Study, x: number, bottom: number, scale: number) => {
          p.push()
          p.translate(x, bottom - cat.ground * scale)
          p.scale(scale)
          // the ground, scribbled
          for (let i = 0; i < 3; i++) {
            const inset = p.random(-16, 12)
            stroke(sample(`M${inset} ${cat.ground + 1 + i * 1.5} L${cat.width - inset + p.random(-10, 10)} ${cat.ground + 1 + i * 1.5 + p.random(-1, 1)}`, 3), 1, 74, 1.2)
          }
          for (const each of cat.ovals) oval(each)
          for (const d of cat.guides) stroke(sample(d, 2.2), 0.8, 78, 1.3)
          for (const d of cat.shade) shade(d)
          for (const d of cat.contour) find(d, 1.1, 180)
          for (const d of cat.heavy) find(d, 1.55, 205)
          for (const d of cat.detail) stroke(sample(d, 1.2), 1.05, 170, 0.4)
          p.pop()
        }

        const render = () => {
          p.clear()
          p.noFill()
          p.strokeCap(p.ROUND)
          // the same drawing on every load and resize
          p.randomSeed(23)
          p.noiseSeed(23)
          const floor = p.height - 3
          if (p.width < 760) {
            const scale = 0.66
            study(CURL, 18, floor, scale)
            study(GROOM, p.width - 14 - GROOM.width * scale, floor, scale)
            return
          }
          const scale = 0.95
          const groomX = p.width - Math.max(28, p.width * 0.07) - GROOM.width * scale
          study(STRETCH, Math.max(24, p.width * 0.06), floor, scale)
          study(CURL, groomX - CURL.width * scale - 56, floor, scale)
          study(GROOM, groomX, floor, scale)
        }

        p.setup = () => {
          p.pixelDensity(Math.min(2, window.devicePixelRatio || 1))
          p.createCanvas(window.innerWidth, window.innerHeight)
          p.noLoop()
        }
        p.draw = render
        p.windowResized = () => {
          p.resizeCanvas(window.innerWidth, window.innerHeight)
          p.redraw()
        }
      }, parent)
    })

    return () => {
      cancelled = true
      instance?.remove()
    }
  }, [])

  return <div ref={host} className="cats" aria-hidden />
}
