'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useSpring, useTransform, type MotionValue } from 'framer-motion'
import { along, from, pencil, seeded, type Curve, type Stroke } from '@/components/sketch'

// A sprig of the background branch, drawn behind a link while it is hovered or
// focused: same pencil, same stems and flower heads, laid out to the width of
// the word. The stem runs under the text from its first letter to a head past
// its last, and longer words sprout side branches on the way. One spring
// drives it all: each stroke owns a slice of it, so the sprig un-draws in
// reverse and an interrupted hover turns around from wherever the pencil is.

// width and em are in pixels, so the line is the same weight behind every link
function sketch(seed: string, width: number, em: number): Stroke[] {
  let hash = 2166136261
  for (let index = 0; index < seed.length; index++) hash = Math.imul(hash ^ seed.charCodeAt(index), 16777619)
  const random = seeded(hash)
  // sized so the heads here match the small heads on the branch
  const { stem, joint, head } = pencil(random, em / 110)
  const middle = em // the drawing is two ems tall, centred on the text

  const spine: Curve = [
    [-0.3 * em, middle + 0.5 * em],
    [width * 0.35, middle + 0.64 * em],
    [width * 0.7, middle + 0.52 * em],
    [width - 0.05 * em, middle + 0.14 * em],
  ]
  const strokes = stem(spine, 2, 0, 0.5)

  // a side branch every couple of ems, alternately above and below the line
  const branches = Math.floor(width / (2.4 * em))
  for (let branch = 0; branch < branches; branch++) {
    const t = (branch + 0.55 + random() * 0.2) / (branches + 0.9)
    const up = branch % 2 === 0
    const start = along(spine, t)
    const node: [number, number] = [start[0] + (0.75 + random() * 0.25) * em, middle + (up ? -0.48 : 0.86) * em]
    const twig = from(start, [0.35 * em, (up ? -0.1 : 0.12) * em], [node[0] - 0.3 * em, node[1] + (up ? 0.3 : -0.12) * em], node)
    const starts = t * 0.5
    strokes.push(...stem(twig, 1, starts, 0.2), joint(start, starts))
    strokes.push(...head({ node, at: [node[0] + 0.3 * em, node[1] + (up ? -0.34 : 0.24) * em], rx: 0.4 * em, ry: 0.34 * em, florets: 4, starts: starts + 0.19 }))
  }

  strokes.push(...head({ node: spine[3], at: [width + 0.3 * em, middle - 0.22 * em], rx: 0.5 * em, ry: 0.46 * em, florets: 6, starts: 0.46 }))

  // squeeze the timeline into 0..1 for the spring
  const ends = Math.max(...strokes.map((stroke) => stroke.starts + stroke.spans))
  return strokes.map((stroke) => ({ ...stroke, starts: Math.max(stroke.starts, 0) / ends, spans: stroke.spans / ends }))
}

function SprigStroke({ stroke, progress }: { stroke: Stroke; progress: MotionValue<number> }) {
  const pathLength = useTransform(progress, [stroke.starts, stroke.starts + stroke.spans], [0, 1], { clamp: true })
  const opacity = useTransform(progress, [stroke.starts, stroke.starts + 0.01], [0, 1], { clamp: true })
  return <motion.path d={stroke.d} className={stroke.faint ? 'link-flower-faint' : undefined} style={{ pathLength, opacity }} />
}

export function LinkFlower({ seed, drawn, still }: { seed: string; drawn: boolean; still: boolean }) {
  const ref = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState<{ width: number; em: number } | null>(null)
  const progress = useSpring(0, { stiffness: 60, damping: 19 })

  // the drawing is fitted to the link, so it has to know how wide the word is
  useEffect(() => {
    const link = ref.current?.parentElement
    if (!link) return
    const measure = () => {
      const width = link.offsetWidth
      const em = parseFloat(getComputedStyle(link).fontSize)
      setSize((current) => (current && current.width === width && current.em === em ? current : { width, em }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(link)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (still) progress.jump(drawn ? 1 : 0)
    else progress.set(drawn ? 1 : 0)
  }, [drawn, still, progress])

  const strokes = useMemo(() => (size ? sketch(seed, size.width, size.em) : []), [seed, size])

  return (
    <svg ref={ref} className="link-flower" viewBox={size ? `0 0 ${size.width} ${size.em * 2}` : undefined} aria-hidden>
      {strokes.map((stroke, index) => (
        <SprigStroke key={`${size?.width}-${index}`} stroke={stroke} progress={progress} />
      ))}
    </svg>
  )
}
