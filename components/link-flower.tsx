'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useSpring, useTransform, type MotionValue } from 'framer-motion'
import { along, pencil, seeded, type Curve, type Point, type Stroke } from '@/components/sketch'

// A garland from the background branch, drawn behind a link while it is hovered
// or focused: same pencil, same stems and flower heads. It is mirrored about
// the middle of the word: two stems set off from the centre under the text,
// carry leaves in evenly spaced pairs, and each end in a fanned head beside the word. One
// spring drives it all: each stroke owns a slice of it, so it grows from the
// centre outward, un-draws back to the centre, and an interrupted hover turns
// around from wherever the pencil is.

// width and em are in pixels, so the line is the same weight behind every link
function sketch(seed: string, width: number, em: number): Stroke[] {
  let hash = 2166136261
  for (let index = 0; index < seed.length; index++) hash = Math.imul(hash ^ seed.charCodeAt(index), 16777619)
  // sized so the heads here match the small heads on the branch
  const { stem, joint, head, bud } = pencil(seeded(hash), em / 110)
  const middle = em // the drawing is two ems tall, centred on the text
  const centre: Point = [width / 2, middle + 0.64 * em]
  const strokes: Stroke[] = [joint(centre, 0)]
  // the stem clears the word before turning up; a very short word still gets room for a leaf
  const end = Math.max(width / 2 + 0.18 * em, 0.78 * em)
  const pairs = Math.max(1, Math.round(end / (0.85 * em)))

  for (const side of [-1, 1]) {
    const out = (distance: number) => width / 2 + side * distance
    const spine: Curve = [centre, [out(end * 0.45), middle + 0.72 * em], [out(end - 0.04 * em), middle + 0.7 * em], [out(end), middle + 0.3 * em]]
    strokes.push(...stem(spine, 1, 0, 0.5))
    // leaves in pairs along the stem, pointing the way it grows
    for (let index = 0; index < pairs; index++) {
      const t = ((index + 0.8) / (pairs + 0.8)) * 0.78
      const [x, y] = along(spine, t)
      strokes.push(...bud([x, y], [x + side * 0.25 * em, y + 0.13 * em], t * 0.5))
      strokes.push(...bud([x, y], [x + side * 0.25 * em, y - 0.1 * em], t * 0.5 + 0.02))
    }
    strokes.push(...head({ node: spine[3], at: [out(end + 0.1 * em), middle - 0.12 * em], rx: 0.27 * em, ry: 0.4 * em, florets: 5, starts: 0.46, even: true }))
  }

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
