'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion, useSpring, useTransform, useVelocity, type MotionValue } from 'framer-motion'
import { along, pencil, seeded, type Curve, type Point, type Stroke } from '@/components/sketch'

// The hover candidates. Each one draws with the branch's pencil, in link
// pixels, from where the letters actually are, so the flowers grow out of the
// text rather than sitting behind it. One spring per link drives the drawing:
// every stroke owns a slice of it, so leaving un-draws in reverse and an
// interrupted hover turns around from wherever the pencil is.

export type Variant = 'end' | 'letter' | 'sprout' | 'cursor'

type Glyph = { char: string; left: number; right: number; inkLeft: number; inkRight: number; top: number; bottom: number }
type Metrics = { width: number; em: number; baseline: number; glyphs: Glyph[] }

// where every letter sits, and where its ink starts and stops
function measure(link: HTMLElement): Metrics | null {
  const text = Array.from(link.childNodes).find((node) => node.nodeType === Node.TEXT_NODE)
  const context = document.createElement('canvas').getContext('2d')
  if (!text?.textContent || !context) return null
  const box = link.getBoundingClientRect()
  const style = getComputedStyle(link)
  const em = parseFloat(style.fontSize)
  context.font = `${style.fontWeight} ${em}px ${style.fontFamily}`
  const face = context.measureText('Hg')
  const ascent = face.fontBoundingBoxAscent ?? em * 0.9
  const descent = face.fontBoundingBoxDescent ?? em * 0.25
  // the text is centred in its line box
  const baseline = (box.height - (ascent + descent)) / 2 + ascent
  const range = document.createRange()
  const glyphs = Array.from(text.textContent, (char, index): Glyph => {
    range.setStart(text, index)
    range.setEnd(text, index + 1)
    const { left, right } = range.getBoundingClientRect()
    const ink = context.measureText(char)
    return {
      char,
      left: left - box.left,
      right: right - box.left,
      inkLeft: left - box.left - ink.actualBoundingBoxLeft,
      inkRight: left - box.left + ink.actualBoundingBoxRight,
      top: baseline - ink.actualBoundingBoxAscent,
      bottom: baseline + ink.actualBoundingBoxDescent,
    }
  })
  return { width: box.width, em, baseline, glyphs }
}

const hashed = (seed: string) => {
  let hash = 2166136261
  for (let index = 0; index < seed.length; index++) hash = Math.imul(hash ^ seed.charCodeAt(index), 16777619)
  return hash
}

// squeeze a drawing's timeline into 0..1 for the spring
const timed = (strokes: Stroke[]) => {
  const ends = Math.max(...strokes.map((stroke) => stroke.starts + stroke.spans))
  return strokes.map((stroke) => ({ ...stroke, starts: Math.max(stroke.starts, 0) / ends, spans: stroke.spans / ends }))
}

// A: a flower after the last letter, its stem coming up from the baseline
function endBloom({ width, em, baseline }: Metrics, seed: string) {
  const { stem, bud, head } = pencil(seeded(hashed(seed)), em / 110)
  const x = width + 0.1 * em
  const spine: Curve = [[x, baseline + 0.02 * em], [x - 0.01 * em, baseline - 0.2 * em], [x + 0.09 * em, baseline - 0.36 * em], [x + 0.19 * em, baseline - 0.52 * em]]
  const leaf = along(spine, 0.42)
  return timed([
    ...stem(spine, 1, 0, 0.4),
    ...bud(leaf, [leaf[0] + 0.2 * em, leaf[1] - 0.05 * em], 0.17),
    ...head({ node: spine[3], at: [spine[3][0] + 0.05 * em, spine[3][1] - 0.27 * em], rx: 0.24 * em, ry: 0.24 * em, florets: 5, starts: 0.36, even: true }),
  ])
}

// B: petals open around the roundest letter, or the two roundest when they balance each other
function letterBloom({ em, glyphs }: Metrics, seed: string) {
  const random = seeded(hashed(seed))
  const { loop } = pencil(random, em / 110)
  const round = (char: string) => ('oO0'.includes(char) ? 3 : '@QGDCceadbpqg'.includes(char) ? 2 : 1)
  const centre = (glyphs.length - 1) / 2
  const best = Math.max(...glyphs.map((glyph) => round(glyph.char)))
  const candidates = glyphs.map((_, index) => index).filter((index) => round(glyphs[index].char) === best)
  candidates.sort((a, b) => Math.abs(a - centre) - Math.abs(b - centre))
  const first = candidates[0]
  const twin = candidates.find((index) => (index - centre) * (first - centre) < 0 && Math.abs(Math.abs(index - centre) - Math.abs(first - centre)) <= 1)
  const strokes: Stroke[] = []
  for (const index of twin === undefined ? [first] : [first, twin]) {
    const glyph = glyphs[index]
    const x = (glyph.inkLeft + glyph.inkRight) / 2
    const y = (glyph.top + glyph.bottom) / 2
    const radius = Math.max(glyph.inkRight - glyph.inkLeft, glyph.bottom - glyph.top) / 2
    // petals start tucked just under the letter's edge, so they read as growing out of it
    const petals = radius > 0.3 * em ? 9 : 7
    for (let petal = 0; petal < petals; petal++) {
      const angle = -Math.PI / 2 + (petal / petals) * Math.PI * 2 + (random() - 0.5) * 0.12
      const reach = radius + 0.15 * em
      strokes.push({ d: loop(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, 0.18 * em, 0.085 * em, angle), starts: petal * 0.08, spans: 0.2 })
      // and a vein down the middle of each
      const [from, to] = [radius + 0.03 * em, radius + 0.2 * em]
      strokes.push({ d: `M${(x + Math.cos(angle) * from).toFixed(2)} ${(y + Math.sin(angle) * from).toFixed(2)}L${(x + Math.cos(angle) * to).toFixed(2)} ${(y + Math.sin(angle) * to).toFixed(2)}`, starts: petal * 0.08 + 0.12, spans: 0.1, faint: true })
    }
  }
  return timed(strokes)
}

// C: buds off the tops of a few evenly chosen letters, left to right
function sprouts({ em, glyphs }: Metrics, seed: string) {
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
  return timed(strokes)
}

// D: one flower, drawn around its own foot, that the link then carries about
function riderBloom(em: number, seed: string) {
  const random = seeded(hashed(seed))
  const { loop, stem } = pencil(random, em / 110)
  const spine: Curve = [[0, 0.03 * em], [0, -0.08 * em], [0.02 * em, -0.15 * em], [0.02 * em, -0.22 * em]]
  const heart: Point = [0.02 * em, -0.39 * em]
  const strokes: Stroke[] = [
    ...stem(spine, 1, 0, 0.3),
    { d: loop(heart[0], heart[1], 0.3 * em, 0.3 * em, 0), starts: 0.2, spans: 0.3, faint: true },
    { d: loop(heart[0], heart[1], 0.05 * em, 0.05 * em, 0), starts: 0.26, spans: 0.1 },
  ]
  const petals = 7
  for (let petal = 0; petal < petals; petal++) {
    const angle = -Math.PI / 2 + (petal / petals) * Math.PI * 2 + (random() - 0.5) * 0.14
    strokes.push({ d: loop(heart[0] + Math.cos(angle) * 0.145 * em, heart[1] + Math.sin(angle) * 0.145 * em, 0.115 * em, 0.066 * em, angle), starts: 0.32 + petal * 0.06, spans: 0.14 })
  }
  return timed(strokes)
}

function InkStroke({ stroke, progress }: { stroke: Stroke; progress: MotionValue<number> }) {
  const pathLength = useTransform(progress, [stroke.starts, stroke.starts + stroke.spans], [0, 1], { clamp: true })
  const opacity = useTransform(progress, [stroke.starts, stroke.starts + 0.01], [0, 1], { clamp: true })
  return <motion.path d={stroke.d} className={stroke.faint ? 'lab-ink-faint' : undefined} style={{ pathLength, opacity }} />
}

function Ink({ strokes, progress }: { strokes: Stroke[]; progress: MotionValue<number> }) {
  return (
    <svg className="lab-ink" viewBox="0 0 1 1" aria-hidden>
      {strokes.map((stroke, index) => (
        <InkStroke key={`${index}-${stroke.d.length}`} stroke={stroke} progress={progress} />
      ))}
    </svg>
  )
}

export function LabLink({ variant, href, children }: { variant: Variant; href: string; children: string }) {
  const ref = useRef<HTMLAnchorElement>(null)
  const still = Boolean(useReducedMotion())
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const active = hovered || focused

  // the drawings are fitted to the letters, so measure them, and again if the type changes
  useEffect(() => {
    const link = ref.current
    if (!link) return
    const update = () => setMetrics(measure(link))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(link)
    document.fonts.ready.then(update)
    return () => observer.disconnect()
  }, [])

  const progress = useSpring(0, { stiffness: 70, damping: 18 })
  useEffect(() => {
    if (still) progress.jump(active ? 1 : 0)
    else progress.set(active ? 1 : 0)
  }, [active, still, progress])

  // C warms the text as it sprouts
  const warmth = useTransform(progress, [0, 1], ['#efeeec', '#f5dfba'])

  // D: the flower stands on the letter under the pointer and is carried along the tops of the letters
  const x = useSpring(0, { stiffness: 190, damping: 20 })
  const y = useSpring(0, { stiffness: 190, damping: 20 })
  const lean = useSpring(useTransform(useVelocity(x), [-700, 700], [16, -16], { clamp: true }), { stiffness: 140, damping: 14 })
  const stand = (at: number, arrive: boolean) => {
    if (!metrics) return
    const glyph = metrics.glyphs.find((candidate) => at < candidate.right) ?? metrics.glyphs[metrics.glyphs.length - 1]
    const foot = Math.min(Math.max(at, glyph.inkLeft), glyph.inkRight)
    if (arrive || still) {
      x.jump(foot)
      y.jump(glyph.top)
    } else {
      x.set(foot)
      y.set(glyph.top)
    }
  }
  const pointerAt = (event: { clientX: number; currentTarget: HTMLElement }) => event.clientX - event.currentTarget.getBoundingClientRect().left

  const strokes = useMemo(() => {
    if (!metrics) return []
    if (variant === 'end') return endBloom(metrics, href)
    if (variant === 'letter') return letterBloom(metrics, href)
    if (variant === 'sprout') return sprouts(metrics, href)
    return riderBloom(metrics.em, href)
  }, [metrics, variant, href])

  return (
    <motion.a
      ref={ref}
      href={href}
      className="lab-link"
      style={variant === 'sprout' ? { color: warmth } : undefined}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      onPointerEnter={variant === 'cursor' ? (event) => stand(pointerAt(event), !active) : undefined}
      onPointerMove={variant === 'cursor' ? (event) => stand(pointerAt(event), false) : undefined}
      onFocus={(event) => {
        if (!event.currentTarget.matches(':focus-visible')) return
        // from the keyboard there is no pointer, so the flower takes the middle of the word
        if (variant === 'cursor' && metrics && !hovered) stand(metrics.width / 2, true)
        setFocused(true)
      }}
      onBlur={() => setFocused(false)}
    >
      {variant === 'cursor' ? (
        <motion.span className="lab-rider" style={{ x, y, rotate: still ? 0 : lean }} aria-hidden>
          <Ink strokes={strokes} progress={progress} />
        </motion.span>
      ) : (
        <Ink strokes={strokes} progress={progress} />
      )}
      {children}
    </motion.a>
  )
}
