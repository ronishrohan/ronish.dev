'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useTransform, type MotionValue } from 'framer-motion'
import { pencil, seeded, type Point, type Stroke } from '@/components/sketch'

// Hover and keyboard focus for links: buds come up off the tops of a few
// evenly chosen letters, left to right, in the branch's pencil, while the text
// warms (see TextLink). The buds are drawn from where the letters actually
// sit, so they grow out of the text. Driven by the link's spring: each stroke
// owns a slice of it, so leaving un-draws in reverse and an interrupted hover
// turns around from wherever the pencil is.

type Glyph = { inkLeft: number; inkRight: number; top: number }
type Metrics = { em: number; glyphs: Glyph[] }

// where every letter's ink starts, stops and tops out, in link pixels
function measure(link: HTMLElement): Metrics | null {
  const text = Array.from(link.childNodes).find((node) => node.nodeType === Node.TEXT_NODE)
  const context = document.createElement('canvas').getContext('2d')
  if (!text?.textContent || !context) return null
  const box = link.getBoundingClientRect()
  const style = getComputedStyle(link)
  const em = parseFloat(style.fontSize)
  const lineHeight = parseFloat(style.lineHeight) || em * 1.3
  context.font = `${style.fontWeight} ${em}px ${style.fontFamily}`
  const face = context.measureText('Hg')
  const ascent = face.fontBoundingBoxAscent ?? em * 0.9
  const descent = face.fontBoundingBoxDescent ?? em * 0.25
  // the text is centred in each line box; a long title can wrap onto more than one
  const baseline = (lineHeight - (ascent + descent)) / 2 + ascent
  const range = document.createRange()
  const glyphs: Glyph[] = []
  Array.from(text.textContent).forEach((char, index) => {
    if (!char.trim()) return
    range.setStart(text, index)
    range.setEnd(text, index + 1)
    const { left, top } = range.getBoundingClientRect()
    const ink = context.measureText(char)
    const line = Math.round((top - box.top) / lineHeight) * lineHeight
    glyphs.push({
      inkLeft: left - box.left - ink.actualBoundingBoxLeft,
      inkRight: left - box.left + ink.actualBoundingBoxRight,
      top: line + baseline - ink.actualBoundingBoxAscent,
    })
  })
  return glyphs.length ? { em, glyphs } : null
}

const hashed = (seed: string) => {
  let hash = 2166136261
  for (let index = 0; index < seed.length; index++) hash = Math.imul(hash ^ seed.charCodeAt(index), 16777619)
  return hash
}

function sprouts({ em, glyphs }: Metrics, seed: string): Stroke[] {
  const random = seeded(hashed(seed))
  const { bud } = pencil(random, em / 110)
  const count = Math.max(1, Math.round(glyphs.length / 2.4))
  const strokes: Stroke[] = []
  for (let sprout = 0; sprout < count; sprout++) {
    const glyph = glyphs[Math.min(glyphs.length - 1, Math.floor(((sprout + 0.5) * glyphs.length) / count))]
    const base: Point = [(glyph.inkLeft + glyph.inkRight) / 2, glyph.top + 0.015 * em]
    const tip: Point = [base[0] + (random() - 0.5) * 0.14 * em, base[1] - (0.2 + random() * 0.14) * em]
    const starts = (sprout / count) * 0.55
    strokes.push(...bud(base, tip, starts))
    // every other one is a little sprig of three
    if (sprout % 2 === 0) {
      const fork: Point = [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2]
      strokes.push(...bud(fork, [fork[0] - 0.11 * em, fork[1] - 0.09 * em], starts + 0.06), ...bud(fork, [fork[0] + 0.11 * em, fork[1] - 0.09 * em], starts + 0.08))
    }
  }
  // squeeze the timeline into 0..1 for the spring
  const ends = Math.max(...strokes.map((stroke) => stroke.starts + stroke.spans))
  return strokes.map((stroke) => ({ ...stroke, starts: Math.max(stroke.starts, 0) / ends, spans: stroke.spans / ends }))
}

function SproutStroke({ stroke, progress }: { stroke: Stroke; progress: MotionValue<number> }) {
  const pathLength = useTransform(progress, [stroke.starts, stroke.starts + stroke.spans], [0, 1], { clamp: true })
  const opacity = useTransform(progress, [stroke.starts, stroke.starts + 0.01], [0, 1], { clamp: true })
  return <motion.path d={stroke.d} className={stroke.faint ? 'link-sprouts-faint' : undefined} style={{ pathLength, opacity }} />
}

export function LinkSprouts({ seed, progress }: { seed: string; progress: MotionValue<number> }) {
  const ref = useRef<SVGSVGElement>(null)
  const [metrics, setMetrics] = useState<Metrics | null>(null)

  // the buds are fitted to the letters, so measure them, and again if the type changes
  useEffect(() => {
    const link = ref.current?.parentElement
    if (!link) return
    const update = () => setMetrics(measure(link))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(link)
    document.fonts.ready.then(update)
    return () => observer.disconnect()
  }, [])

  const strokes = useMemo(() => (metrics ? sprouts(metrics, seed) : []), [metrics, seed])

  return (
    <svg ref={ref} className="link-sprouts" viewBox="0 0 1 1" aria-hidden>
      {strokes.map((stroke, index) => (
        <SproutStroke key={`${index}-${stroke.d.length}`} stroke={stroke} progress={progress} />
      ))}
    </svg>
  )
}
