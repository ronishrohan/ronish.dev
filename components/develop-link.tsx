'use client'

import type { AnchorHTMLAttributes } from 'react'

// A link that re-develops when you point at it or tab to it: the intro's blur and
// purple/pink fringe (see .intro-line in globals.css), replayed small and quick. Each
// run starts from whatever the text looks like right now, rises to full haze and settles
// on the intro's curve, so pointing again mid-way never jumps. The effect sits on an
// inner span: the text never moves, and the focus outline stays sharp.

const INTRO_EASE = 'cubic-bezier(.25,.5,.6,.85)'
// full haze: a soft blur and the fringe at the intro's strength (purple left, pink right)
const HAZE = { filter: 'blur(0.08em)', textShadow: '-0.07em 0 0 rgba(164, 92, 255, 0.55), 0.07em 0 0 rgba(255, 95, 168, 0.55)' }
const CLEAR = { filter: 'blur(0em)', textShadow: '0em 0 0 rgba(164, 92, 255, 0), 0em 0 0 rgba(255, 95, 168, 0)' }

function develop(link: HTMLAnchorElement) {
  const text = link.firstElementChild
  if (!(text instanceof HTMLElement) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const now = getComputedStyle(text)
  const from = {
    filter: now.filter === 'none' ? CLEAR.filter : now.filter,
    textShadow: now.textShadow === 'none' ? CLEAR.textShadow : now.textShadow,
  }
  text.getAnimations().forEach((running) => running.cancel())
  text.animate([{ ...from, offset: 0 }, { ...HAZE, offset: 0.12, easing: INTRO_EASE }, { ...CLEAR, offset: 1 }], { duration: 320 })
}

export function DevelopLink({ children, onPointerEnter, onFocus, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...props}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') develop(event.currentTarget)
        onPointerEnter?.(event)
      }}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) develop(event.currentTarget)
        onFocus?.(event)
      }}
    >
      <span className="develop">{children}</span>
    </a>
  )
}
