'use client'

import type { AnchorHTMLAttributes } from 'react'

// A link that lays a soft fill behind itself on hover and keyboard focus. The fill develops
// like the intro text (see .intro-line in globals.css): it comes in blurred with a hint of the
// purple/pink fringe and resolves to a crisp, faint fill on the intro's curve, and blurs away
// on leave. Each change starts from what the fill looks like right now, so a quick re-hover or
// a slide to the next row never jumps. Its resting (hidden) look lives in .fill in globals.css;
// the text itself is never touched.

const INTRO_EASE = 'cubic-bezier(.25,.5,.6,.85)'
const SHOWN = {
  opacity: '1',
  filter: 'drop-shadow(0px 0px 0px rgba(164, 92, 255, 0)) drop-shadow(0px 0px 0px rgba(255, 95, 168, 0)) blur(0px)',
}
// matches .fill, so a hidden fill and a mid-way one interpolate cleanly
const HIDDEN = {
  opacity: '0',
  filter: 'drop-shadow(-3px 0px 0px rgba(164, 92, 255, 0.5)) drop-shadow(3px 0px 0px rgba(255, 95, 168, 0.5)) blur(8px)',
}

function fill(link: HTMLAnchorElement, shown: boolean) {
  const backdrop = link.lastElementChild
  if (!(backdrop instanceof HTMLElement)) return
  const now = getComputedStyle(backdrop)
  const from = { opacity: now.opacity, filter: now.filter }
  backdrop.getAnimations().forEach((running) => running.cancel())
  // reduced motion: straight to the end state, no blur on the way
  const instant = matchMedia('(prefers-reduced-motion: reduce)').matches
  backdrop.animate([from, shown ? SHOWN : HIDDEN], {
    duration: instant ? 0 : shown ? 300 : 200,
    easing: shown ? INTRO_EASE : 'ease-out',
    fill: 'forwards',
  })
}

export function FillLink({ children, className, onPointerEnter, onPointerLeave, onFocus, onBlur, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...props}
      className={className ? `fill-link ${className}` : 'fill-link'}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') fill(event.currentTarget, true)
        onPointerEnter?.(event)
      }}
      onPointerLeave={(event) => {
        // keyboard focus keeps it filled
        if (event.pointerType === 'mouse' && !event.currentTarget.matches(':focus-visible')) fill(event.currentTarget, false)
        onPointerLeave?.(event)
      }}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) fill(event.currentTarget, true)
        onFocus?.(event)
      }}
      onBlur={(event) => {
        if (!event.currentTarget.matches(':hover')) fill(event.currentTarget, false)
        onBlur?.(event)
      }}
    >
      {children}
      <span aria-hidden className="fill" />
    </a>
  )
}
