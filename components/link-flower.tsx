'use client'

import { useEffect, useMemo } from 'react'
import { motion, useSpring, useTransform, type MotionValue } from 'framer-motion'

// A small pencil flower that draws itself behind a link while it is hovered or
// focused, in the same hand as the branch. One spring drives the whole thing:
// each stroke owns a slice of it, so the flower un-draws in reverse and a
// hover that is interrupted simply turns around from wherever the pencil is.

type Point = [number, number]
type Stroke = { d: string; faint?: boolean }

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296
}

// every link gets its own flower, drawn from its address
function sketch(seed: string): Stroke[] {
  let hash = 2166136261
  for (let index = 0; index < seed.length; index++) hash = Math.imul(hash ^ seed.charCodeAt(index), 16777619)
  const random = seeded(hash)
  const number = (value: number) => value.toFixed(1)
  const strokes: Stroke[] = []

  // the heart: a small loop that overshoots where it closes
  const begin = random() * 6
  const heart: Point[] = []
  for (let step = 0; step <= 14; step++) {
    const angle = begin + (step / 14) * Math.PI * 2.2
    const radius = 5.5 * (1 + 0.12 * Math.sin(angle * 2) + (step / 14) * 0.1)
    heart.push([Math.cos(angle) * radius, Math.sin(angle) * radius])
  }
  strokes.push({ d: heart.map(([x, y], index) => `${index ? 'L' : 'M'}${number(x)} ${number(y)}`).join('') })

  const petals = 5 + Math.floor(random() * 2)
  const turn = random() * Math.PI * 2
  for (let petal = 0; petal < petals; petal++) {
    const angle = turn + (petal / petals) * Math.PI * 2 + (random() - 0.5) * 0.25
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)]
    // petals are laid out pointing up, then turned into place
    const at = (x: number, y: number) => `${number(x * cos - y * sin)} ${number(x * sin + y * cos)}`
    const length = 34 + random() * 9
    const width = length * (0.3 + random() * 0.1)
    const lean = (random() - 0.5) * 5
    strokes.push({
      d: `M${at(-1.5, -5)}C${at(-width * (0.9 + random() * 0.3), -length * 0.3)} ${at(-width * 1.15, -length * 0.92)} ${at(lean, -length)}C${at(width * 1.15, -length * 0.92)} ${at(width * (0.9 + random() * 0.3), -length * 0.3)} ${at(1.5, -4)}`,
    })
    strokes.push({ d: `M${at(0, -6)}Q${at(lean * 1.4, -length * 0.4)} ${at(lean * 0.6, -length * 0.74)}`, faint: true })
  }
  return strokes
}

function FlowerStroke({ stroke, progress, from, to }: { stroke: Stroke; progress: MotionValue<number>; from: number; to: number }) {
  const pathLength = useTransform(progress, [from, to], [0, 1], { clamp: true })
  const opacity = useTransform(progress, [from, from + 0.02], [0, 1], { clamp: true })
  return <motion.path d={stroke.d} className={stroke.faint ? 'link-flower-faint' : undefined} style={{ pathLength, opacity }} />
}

export function LinkFlower({ seed, drawn, still }: { seed: string; drawn: boolean; still: boolean }) {
  const strokes = useMemo(() => sketch(seed), [seed])
  const progress = useSpring(0, { stiffness: 110, damping: 22 })

  useEffect(() => {
    if (still) progress.jump(drawn ? 1 : 0)
    else progress.set(drawn ? 1 : 0)
  }, [drawn, still, progress])

  return (
    <svg className="link-flower" viewBox="-50 -50 100 100" aria-hidden>
      {strokes.map((stroke, index) => {
        const from = (index / strokes.length) * 0.62
        return <FlowerStroke key={index} stroke={stroke} progress={progress} from={from} to={from + 0.38} />
      })}
    </svg>
  )
}
