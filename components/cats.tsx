'use client'

import { useEffect, useRef } from 'react'
import type P5 from 'p5'

// Cat sketches along the bottom edge, drawn with p5 as loose chalk lines: every
// stroke wobbles, varies in pressure, tapers at its ends and is gone over twice.
// The drawing sits still; the only motion is the awake cats' pupils following
// the pointer, on a spring.

type Point = [number, number]
type Eye = { cx: number; cy: number; rx: number; ry: number; reach: number }
type Cat = {
  width: number
  height: number
  ground?: number
  outline: string[] // main contours, drawn firmly
  detail: string[] // face, stripes, whiskers: lighter
  fur: string[] // contours that get short fur ticks along them
  hatch: Point[][] // small areas shaded with diagonal strokes
  eyes: Eye[]
}

const CHALK: [number, number, number] = [239, 238, 236]
const STIFFNESS = 170
const DAMPING = 22

const SIT: Cat = {
  width: 160,
  height: 200,
  ground: 195,
  outline: [
    // head, ear to ear
    'M52 62 C45 50 45 36 50 26 L46 5 L66 20 C74 16 86 16 94 20 L114 5 L110 26 C115 36 115 50 108 62 C102 74 91 80 80 80 C69 80 58 74 52 62',
    // flanks and haunches
    'M61 76 C49 90 40 112 38 138 C36 162 41 184 54 194',
    'M99 76 C111 90 120 112 122 138 C124 162 119 184 106 194',
    // front legs and paws
    'M69 112 C67 140 66 168 64 188 C63 196 77 196 78 188 L80 152',
    'M91 112 C93 140 94 168 96 188 C97 196 83 196 82 188 L80 152',
    // tail, curled round the feet
    'M112 190 C136 194 152 180 149 160 C147 148 135 145 132 154',
    'M116 180 C132 183 141 173 139 162',
  ],
  detail: [
    'M51 23 L50 12 L60 20',
    'M109 23 L110 12 L100 20',
    // almond eyes
    'M58 46 C62 39 72 39 76 46 C72 52 62 52 58 46',
    'M84 46 C88 39 98 39 102 46 C98 52 88 52 84 46',
    // nose and mouth
    'M76 58 L84 58 L80 63 L76 58',
    'M80 63 C79 68 73 70 70 66',
    'M80 63 C81 68 87 70 90 66',
    // whiskers
    'M65 62 C53 59 41 57 26 59',
    'M65 66 C53 67 41 69 28 74',
    'M95 62 C107 59 119 57 134 59',
    'M95 66 C107 67 119 69 132 74',
    // tabby marks: forehead, cheeks, flanks, tail
    'M72 23 L74 33',
    'M80 21 L80 32',
    'M88 23 L86 33',
    'M55 51 L47 49',
    'M56 56 L48 57',
    'M105 51 L113 49',
    'M104 56 L112 57',
    'M41 126 C47 128 52 132 54 139',
    'M39 146 C45 148 50 152 52 159',
    'M40 166 C46 168 50 171 52 177',
    'M119 126 C113 128 108 132 106 139',
    'M121 146 C115 148 110 152 108 159',
    'M120 166 C114 168 110 171 108 177',
    'M128 184 L130 192',
    'M139 178 L144 186',
    'M144 166 L151 168',
  ],
  fur: [
    'M52 62 C46 52 45 44 47 36',
    'M108 62 C114 52 115 44 113 36',
    'M70 84 C74 92 86 92 90 84',
    'M38 138 C37 160 41 180 52 192',
    'M122 138 C123 160 119 180 108 192',
  ],
  hatch: [
    [
      [51, 23],
      [50, 12],
      [60, 20],
    ],
    [
      [109, 23],
      [110, 12],
      [100, 20],
    ],
  ],
  eyes: [
    { cx: 67, cy: 46, rx: 3.4, ry: 4.9, reach: 2.2 },
    { cx: 93, cy: 46, rx: 3.4, ry: 4.9, reach: 2.2 },
  ],
}

const LOAF: Cat = {
  width: 240,
  height: 110,
  ground: 106,
  outline: [
    // head on the left, back rising to the rump
    'M38 104 C22 102 13 88 18 72 C11 64 12 50 20 42 L18 17 L38 32 C46 28 56 28 64 33 L83 17 L82 44 C104 32 150 28 182 38 C211 46 227 68 220 90 C218 100 210 106 198 106',
    'M38 104 C84 108 150 108 198 106',
    // tucked paws
    'M50 104 C50 93 68 93 68 104',
    'M78 104 C78 93 96 93 96 104',
    // tail wrapped along the front
    'M214 92 C200 81 160 85 132 94 C121 97 117 102 124 105',
  ],
  detail: [
    'M23 36 L23 25 L33 32',
    'M79 37 L79 25 L69 32',
    // closed eyes
    'M29 56 C33 61 40 61 44 56',
    'M58 56 C62 61 69 61 73 56',
    'M48 66 L54 66 L51 70 L48 66',
    'M51 70 C50 74 45 75 43 72',
    'M51 70 C52 74 57 75 59 72',
    'M27 68 C19 66 11 66 1 68',
    'M27 72 C19 73 11 76 3 80',
    'M75 68 C83 66 91 66 100 67',
    // tabby marks
    'M44 34 L45 42',
    'M51 32 L51 42',
    'M58 34 L57 42',
    'M110 34 C113 42 113 48 110 55',
    'M130 32 C134 40 134 47 131 55',
    'M150 33 C155 41 155 48 152 56',
    'M170 36 C176 44 176 51 173 59',
    'M190 44 C197 52 197 58 193 66',
    'M196 86 L199 94',
    'M176 85 L178 93',
    'M156 86 L157 94',
  ],
  fur: ['M82 44 C104 32 150 28 182 38 C211 46 227 68 220 90', 'M18 72 C12 64 12 52 18 44'],
  hatch: [
    [
      [23, 36],
      [23, 25],
      [33, 32],
    ],
    [
      [79, 37],
      [79, 25],
      [69, 32],
    ],
  ],
  eyes: [],
}

const PEEK: Cat = {
  width: 200,
  height: 90,
  outline: ['M20 96 C15 66 23 46 36 38 L30 5 L64 26 C84 18 116 18 136 26 L170 5 L164 38 C177 46 185 66 180 96'],
  detail: [
    'M40 34 L38 17 L55 27',
    'M160 34 L162 17 L145 27',
    // round, wide eyes
    'M57 62 C57 47 83 47 83 62 C83 76 57 76 57 62',
    'M117 62 C117 47 143 47 143 62 C143 76 117 76 117 62',
    'M95 79 L105 79 L100 85 L95 79',
    'M48 78 C34 75 20 73 2 75',
    'M48 83 C34 84 20 87 4 92',
    'M152 78 C166 75 180 73 198 75',
    'M152 83 C166 84 180 87 196 92',
    'M89 29 L91 42',
    'M100 26 L100 41',
    'M111 29 L109 42',
    'M34 58 L25 56',
    'M35 65 L26 66',
    'M166 58 L175 56',
    'M165 65 L174 66',
  ],
  fur: ['M36 38 C24 46 17 62 19 82', 'M164 38 C176 46 183 62 181 82'],
  hatch: [
    [
      [40, 34],
      [38, 17],
      [55, 27],
    ],
    [
      [160, 34],
      [162, 17],
      [145, 27],
    ],
  ],
  eyes: [
    { cx: 70, cy: 62, rx: 5.6, ry: 7.6, reach: 4.2 },
    { cx: 130, cy: 62, rx: 5.6, ry: 7.6, reach: 4.2 },
  ],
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

const inside = (x: number, y: number, polygon: Point[]) => {
  let hit = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

export function Cats() {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const parent = host.current
    if (!parent) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let cancelled = false
    let instance: P5 | undefined
    let detach = () => {}

    import('p5').then(({ default: P5Constructor }) => {
      if (cancelled) return

      instance = new P5Constructor((p: P5) => {
        let layer: P5.Graphics | undefined
        // pupils in screen pixels, each with its own spring
        let pupils: { x: number; y: number; rx: number; ry: number; reach: number; scale: number; ox: number; oy: number; vx: number; vy: number; tx: number; ty: number }[] = []

        // one chalk stroke: wobbly, uneven pressure, thin at both ends, gone over twice
        const chalk = (g: P5.Graphics, points: Point[], weight: number, alpha: number, wobble: number, passes = 2) => {
          for (let pass = 0; pass < passes; pass++) {
            const seed = p.random(1000)
            const loose = pass === 0 ? 0.7 : 1.5
            let prev: Point | undefined
            for (let i = 0; i < points.length; i++) {
              const t = i / (points.length - 1)
              const here: Point = [
                points[i][0] + (p.noise(seed, i * 0.07) - 0.5) * 2 * wobble * loose,
                points[i][1] + (p.noise(seed + 31, i * 0.07) - 0.5) * 2 * wobble * loose,
              ]
              if (prev && p.noise(seed + 5, i * 0.3) > 0.2) {
                const taper = Math.min(1, t * 7, (1 - t) * 7)
                const pressure = 0.5 + 0.8 * p.noise(seed + 77, i * 0.04)
                g.strokeWeight(weight * pressure * (0.4 + 0.6 * taper))
                g.stroke(CHALK[0], CHALK[1], CHALK[2], alpha * (pass === 0 ? 1 : 0.5) * (0.55 + 0.45 * pressure))
                g.line(prev[0], prev[1], here[0], here[1])
              }
              prev = here
            }
          }
        }

        // short strokes leaning off a contour, like fur catching the light
        const fur = (g: P5.Graphics, points: Point[]) => {
          for (let i = 3; i < points.length - 3; i += 3) {
            if (p.random() < 0.35) continue
            const [ax, ay] = points[i - 2]
            const [bx, by] = points[i + 2]
            const length = Math.hypot(bx - ax, by - ay) || 1
            // outward normal, tilted along the direction of travel
            const nx = (by - ay) / length
            const ny = -(bx - ax) / length
            const tx = (bx - ax) / length
            const ty = (by - ay) / length
            const reach = p.random(2.5, 5.5)
            const [x, y] = points[i]
            chalk(g, [
              [x, y],
              [x + (nx * 0.5 + tx * 0.3) * reach, y + (ny * 0.5 + ty * 0.3) * reach],
              [x + (nx + tx * 0.7) * reach, y + (ny + ty * 0.7) * reach],
            ], 0.9, 105, 0.3, 1)
          }
        }

        const hatch = (g: P5.Graphics, polygon: Point[]) => {
          const xs = polygon.map((point) => point[0])
          const ys = polygon.map((point) => point[1])
          const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
          for (let offset = x0 - (y1 - y0); offset < x1; offset += 2.4) {
            const run: Point[] = []
            for (let y = y0; y <= y1; y += 0.8) {
              const x = offset + (y - y0)
              if (inside(x, y, polygon)) run.push([x, y])
            }
            if (run.length > 2) chalk(g, run, 0.8, 95, 0.25, 1)
          }
        }

        const drawCat = (g: P5.Graphics, cat: Cat, x: number, y: number, scale: number) => {
          g.push()
          g.translate(x, y)
          g.scale(scale)
          if (cat.ground) {
            // a loose scribble of ground under the cat
            for (let i = 0; i < 3; i++) {
              const inset = p.random(-14, 10)
              chalk(g, sample(`M${inset} ${cat.ground + i * 1.4} L${cat.width - inset + p.random(-8, 8)} ${cat.ground + i * 1.4 + p.random(-1, 1)}`, 3), 1, 80, 1.1, 1)
            }
          }
          for (const polygon of cat.hatch) hatch(g, polygon)
          for (const d of cat.fur) fur(g, sample(d, 1.4))
          for (const d of cat.outline) chalk(g, sample(d), 1.5, 205, 0.9)
          for (const d of cat.detail) chalk(g, sample(d, 1.2), 1.05, 165, 0.45)
          g.pop()
          for (const eye of cat.eyes) {
            pupils.push({ x: x + eye.cx * scale, y: y + eye.cy * scale, rx: eye.rx * scale, ry: eye.ry * scale, reach: eye.reach * scale, scale, ox: 0, oy: 0, vx: 0, vy: 0, tx: 0, ty: 0 })
          }
        }

        const build = () => {
          layer?.remove()
          layer = p.createGraphics(p.width, p.height)
          layer.noFill()
          layer.strokeCap(p.ROUND)
          // the same sketch every time, so a resize does not redraw a different cat
          p.randomSeed(11)
          p.noiseSeed(11)
          pupils = []
          const narrow = p.width < 760
          const size = narrow ? 0.72 : 1
          const sitScale = 0.95 * size
          const sitX = p.width - Math.max(28, p.width * 0.08) - SIT.width * sitScale
          drawCat(layer, SIT, sitX, p.height - 198 * sitScale, sitScale)
          if (!narrow) drawCat(layer, LOAF, sitX - LOAF.width * 0.9 - 44, p.height - 109 * 0.9, 0.9)
          const peekScale = 0.95 * size
          drawCat(layer, PEEK, Math.max(24, p.width * 0.07), p.height - PEEK.height * peekScale, peekScale)
        }

        p.setup = () => {
          p.pixelDensity(Math.min(2, window.devicePixelRatio || 1))
          p.createCanvas(window.innerWidth, window.innerHeight)
          build()
          p.noLoop()
        }

        p.draw = () => {
          p.clear()
          if (layer) p.image(layer, 0, 0)
          const dt = Math.min(1 / 30, p.deltaTime / 1000 || 1 / 60)
          let moving = false
          p.noStroke()
          for (const pupil of pupils) {
            pupil.vx += (STIFFNESS * (pupil.tx - pupil.ox) - DAMPING * pupil.vx) * dt
            pupil.vy += (STIFFNESS * (pupil.ty - pupil.oy) - DAMPING * pupil.vy) * dt
            pupil.ox += pupil.vx * dt
            pupil.oy += pupil.vy * dt
            if (Math.abs(pupil.vx) + Math.abs(pupil.vy) > 0.02 || Math.abs(pupil.tx - pupil.ox) + Math.abs(pupil.ty - pupil.oy) > 0.02) moving = true
            const x = pupil.x + pupil.ox
            const y = pupil.y + pupil.oy
            p.fill(CHALK[0], CHALK[1], CHALK[2], 225)
            p.ellipse(x, y, pupil.rx * 2, pupil.ry * 2)
            // a speck of light in each eye
            p.fill(0)
            p.circle(x - pupil.rx * 0.32, y - pupil.ry * 0.34, pupil.rx * 0.62)
          }
          if (!moving) p.noLoop()
        }

        p.windowResized = () => {
          p.resizeCanvas(window.innerWidth, window.innerHeight)
          build()
          p.redraw()
        }

        if (!reduced) {
          // each pupil leans towards the pointer, further the further away it is, up to its reach
          const onMove = (event: PointerEvent) => {
            for (const pupil of pupils) {
              const dx = event.clientX - pupil.x
              const dy = event.clientY - pupil.y
              const distance = Math.hypot(dx, dy) || 1
              const pull = Math.min(1, distance / 160) * pupil.reach
              pupil.tx = (dx / distance) * pull
              pupil.ty = (dy / distance) * pull * 0.6
            }
            p.loop()
          }
          const onLeave = () => {
            for (const pupil of pupils) pupil.tx = pupil.ty = 0
            p.loop()
          }
          addEventListener('pointermove', onMove, { passive: true })
          document.documentElement.addEventListener('pointerleave', onLeave)
          detach = () => {
            removeEventListener('pointermove', onMove)
            document.documentElement.removeEventListener('pointerleave', onLeave)
          }
        }
      }, parent)
    })

    return () => {
      cancelled = true
      detach()
      instance?.remove()
    }
  }, [])

  return <div ref={host} className="cats" aria-hidden />
}
