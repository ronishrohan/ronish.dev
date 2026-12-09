'use client'

import type { AnchorHTMLAttributes } from 'react'

// A link that draws a thin rectangle around itself on hover and keyboard focus. The
// rectangle develops like the intro text (see .intro-line in globals.css): it comes in
// blurred with the purple/pink fringe and resolves to a sharp line on the intro's curve,
// and leaves the same way. Each change starts from what the rectangle looks like right
// now, so a quick re-hover or a slide to the next row never jumps. Its resting (hidden)
// look lives in .frame in globals.css; the text itself is never touched.

const INTRO_EASE = 'cubic-bezier(.25,.5,.6,.85)'
const SHOWN = {
  opacity: '1',
  filter: 'drop-shadow(0px 0px 0px rgba(164, 92, 255, 0)) drop-shadow(0px 0px 0px rgba(255, 95, 168, 0)) blur(0px)',
}
// matches .frame, so a hidden rectangle and a mid-way one interpolate cleanly
const HIDDEN = {
  opacity: '0',
  filter: 'drop-shadow(-2.5px 0px 0px rgba(164, 92, 255, 0.55)) drop-shadow(2.5px 0px 0px rgba(255, 95, 168, 0.55)) blur(5px)',
}

function frame(link: HTMLAnchorElement, shown: boolean) {
  const rectangle = link.lastElementChild
  if (!(rectangle instanceof HTMLElement)) return
  const now = getComputedStyle(rectangle)
  const from = { opacity: now.opacity, filter: now.filter }
  rectangle.getAnimations().forEach((running) => running.cancel())
  // reduced motion: straight to the end state, no blur on the way
  const instant = matchMedia('(prefers-reduced-motion: reduce)').matches
  rectangle.animate([from, shown ? SHOWN : HIDDEN], {
    duration: instant ? 0 : shown ? 300 : 220,
    easing: shown ? INTRO_EASE : 'cubic-bezier(.4,0,.9,.6)',
    fill: 'forwards',
  })
}

export function FrameLink({ children, className, onPointerEnter, onPointerLeave, onFocus, onBlur, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...props}
      className={className ? `frame-link ${className}` : 'frame-link'}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') frame(event.currentTarget, true)
        onPointerEnter?.(event)
      }}
      onPointerLeave={(event) => {
        // keyboard focus keeps it drawn
        if (event.pointerType === 'mouse' && !event.currentTarget.matches(':focus-visible')) frame(event.currentTarget, false)
        onPointerLeave?.(event)
      }}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) frame(event.currentTarget, true)
        onFocus?.(event)
      }}
      onBlur={(event) => {
        if (!event.currentTarget.matches(':hover')) frame(event.currentTarget, false)
        onBlur?.(event)
      }}
    >
      {children}
      <span aria-hidden className="frame" />
    </a>
  )
}
