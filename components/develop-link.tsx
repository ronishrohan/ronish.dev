'use client'

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import type { AnchorHTMLAttributes } from 'react'

// A link that re-develops when you point at it or tab to it: the intro's blur and
// purple/pink fringe (see .intro-line in globals.css), replayed small and quick. One
// value, haze, runs from wherever it is up to 1 and back to 0 on the intro's curve, so
// pointing again mid-way picks up from the current state instead of jumping. The
// effect sits on an inner span: the text never moves, and the focus outline stays sharp.

const INTRO_EASE = [0.25, 0.5, 0.6, 0.85] as const
const BLUR = 0.08 // em at full haze, so it scales with the type
const FRINGE = 0.07 // em at full haze
const FRINGE_ALPHA = 55 // % at full haze, as in the intro

export function DevelopLink({ children, onPointerEnter, onFocus, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const reduceMotion = useReducedMotion()
  const haze = useMotionValue(0)
  const filter = useTransform(haze, (value) => (value < 0.002 ? 'none' : `blur(${(value * BLUR).toFixed(3)}em)`))
  const textShadow = useTransform(haze, (value) => {
    if (value < 0.002) return 'none'
    const [offset, alpha] = [(value * FRINGE).toFixed(3), (value * FRINGE_ALPHA).toFixed(1)]
    return `-${offset}em 0 color-mix(in srgb, var(--intro-purple) ${alpha}%, transparent), ${offset}em 0 color-mix(in srgb, var(--intro-pink) ${alpha}%, transparent)`
  })

  const develop = () => {
    if (reduceMotion) return
    // a quick rise to full haze, then the intro's settle; starting a new one stops the last
    animate(haze, [haze.get(), 1, 0], { duration: 0.32, times: [0, 0.12, 1], ease: ['linear', INTRO_EASE] })
  }

  return (
    <a
      {...props}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') develop()
        onPointerEnter?.(event)
      }}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) develop()
        onFocus?.(event)
      }}
    >
      <motion.span className="develop" style={{ filter, textShadow }}>
        {children}
      </motion.span>
    </a>
  )
}
