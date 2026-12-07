'use client'

import { useEffect, useRef } from 'react'

// An atom-like figure in the background: rings tumbling in 3D around a small
// four-point star. Drawn small and thresholded through a Bayer matrix, so the
// near side of each ring is a solid heavy line and the far side thins out into
// dots, like a 1-bit print. The whole figure leans toward the pointer on a spring.

const SIZE = 340 // canvas pixels; scaled up with hard edges
const INK = [239, 238, 236] // --theme-text

// radius (fraction of the figure), starting angles and turn rates (rad/s) around x and y, fixed roll
const RINGS = [
  { radius: 1, x: 1.15, y: 0.35, roll: 0.42, turnX: 0.11, turnY: 0.23 },
  { radius: 0.94, x: 1.32, y: 1.9, roll: -1.25, turnX: -0.09, turnY: 0.17 },
  { radius: 0.86, x: 0.95, y: 3.6, roll: -1.62, turnX: 0.13, turnY: -0.2 },
  { radius: 0.56, x: 1.2, y: 5.1, roll: 0.12, turnX: -0.16, turnY: 0.31 },
]
const STEPS = 150

const BAYER = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
].map((row) => row.map((value) => ((value + 0.5) / 64) * 255))

export function Orbits() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d', { willReadFrequently: true })
    if (!canvas || !context) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const half = SIZE / 2
    const reach = half * 0.9

    // pointer lean, in radians, followed by a spring
    const lean = { x: 0, y: 0, vx: 0, vy: 0, toX: 0, toY: 0 }
    const onPointerMove = (event: PointerEvent) => {
      lean.toY = (event.clientX / window.innerWidth - 0.5) * 0.7
      lean.toX = (event.clientY / window.innerHeight - 0.5) * -0.7
    }

    const draw = (time: number) => {
      context.clearRect(0, 0, SIZE, SIZE)
      context.strokeStyle = '#fff'
      context.fillStyle = '#fff'
      const [sinLeanX, cosLeanX] = [Math.sin(lean.x), Math.cos(lean.x)]
      const [sinLeanY, cosLeanY] = [Math.sin(lean.y), Math.cos(lean.y)]

      for (const ring of RINGS) {
        const angleX = ring.x + ring.turnX * time
        const angleY = ring.y + ring.turnY * time
        const [sinX, cosX] = [Math.sin(angleX), Math.cos(angleX)]
        const [sinY, cosY] = [Math.sin(angleY), Math.cos(angleY)]
        const [sinRoll, cosRoll] = [Math.sin(ring.roll), Math.cos(ring.roll)]

        const points: [number, number, number][] = []
        for (let step = 0; step <= STEPS; step++) {
          const angle = (step / STEPS) * Math.PI * 2
          let x = Math.cos(angle) * ring.radius
          let y = Math.sin(angle) * ring.radius
          let z = 0
          ;[y, z] = [y * cosX - z * sinX, y * sinX + z * cosX] // tumble around x
          ;[x, z] = [x * cosY + z * sinY, -x * sinY + z * cosY] // and around y
          ;[x, y] = [x * cosRoll - y * sinRoll, x * sinRoll + y * cosRoll] // fixed roll
          ;[y, z] = [y * cosLeanX - z * sinLeanX, y * sinLeanX + z * cosLeanX] // pointer lean
          ;[x, z] = [x * cosLeanY + z * sinLeanY, -x * sinLeanY + z * cosLeanY]
          const scale = 3.6 / (3.6 - z) // a little perspective
          points.push([half + x * reach * scale * 0.82, half + y * reach * scale * 0.82, z])
        }

        // a faint wash over the disc, which the dither turns into a sparse grain
        context.globalAlpha = 0.014
        context.beginPath()
        points.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)))
        context.fill()

        for (let step = 0; step < STEPS; step++) {
          const [x1, y1, z1] = points[step]
          const [x2, y2, z2] = points[step + 1]
          const near = ((z1 + z2) / 2 / ring.radius + 1) / 2 // 0 at the back, 1 at the front
          context.globalAlpha = 0.14 + 0.86 * near ** 1.8
          context.lineWidth = 1.2 + 5 * near ** 1.7
          context.beginPath()
          context.moveTo(x1, y1)
          context.lineTo(x2 + (x2 - x1) * 0.2, y2 + (y2 - y1) * 0.2)
          context.stroke()
        }
      }

      // nucleus: a four-point star, turning slowly
      const star = reach * 0.12
      context.globalAlpha = 1
      context.save()
      context.translate(half, half)
      context.rotate(time * 0.25)
      context.beginPath()
      context.moveTo(star, 0)
      for (let point = 1; point <= 4; point++) {
        const angle = (point * Math.PI) / 2
        const between = angle - Math.PI / 4
        context.quadraticCurveTo(Math.cos(between) * star * 0.3, Math.sin(between) * star * 0.3, Math.cos(angle) * star, Math.sin(angle) * star)
      }
      context.fill()
      context.restore()

      // threshold to one bit
      const image = context.getImageData(0, 0, SIZE, SIZE)
      const data = image.data
      for (let y = 0; y < SIZE; y++) {
        const row = BAYER[y & 7]
        for (let x = 0; x < SIZE; x++) {
          const index = (y * SIZE + x) * 4
          const on = data[index + 3] > row[x & 7]
          data[index] = INK[0]
          data[index + 1] = INK[1]
          data[index + 2] = INK[2]
          data[index + 3] = on ? 255 : 0
        }
      }
      context.putImageData(image, 0, 0)
    }

    if (still) {
      draw(0)
      return
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    let frame = 0
    let last = performance.now()
    let time = 0
    const tick = (now: number) => {
      const delta = Math.min((now - last) / 1000, 0.05)
      last = now
      time += delta
      lean.vx += ((lean.toX - lean.x) * 70 - lean.vx * 13) * delta
      lean.vy += ((lean.toY - lean.y) * 70 - lean.vy * 13) * delta
      lean.x += lean.vx * delta
      lean.y += lean.vy * delta
      draw(time)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onPointerMove)
    }
  }, [])

  return <canvas ref={canvasRef} className="orbits" width={SIZE} height={SIZE} aria-hidden />
}
