'use client'

import { useEffect, useId, useState, useSyncExternalStore, type ReactNode } from 'react'
import { motion, useReducedMotion, useSpring, useTransform, type HTMLMotionProps } from 'framer-motion'
import { LinkSprouts } from '@/components/link-sprouts'

// Which link holds keyboard focus. Shared across links so the highlight leaves
// one and enters the next in the same render, letting it glide between them.
let focused: string | null = null
// true when focus arrived from another link, so the highlight glides in solid instead of fading in
let handedOver = false
const listeners = new Set<() => void>()
const setFocused = (id: string | null) => {
  if (focused === id) return
  handedOver = focused !== null && id !== null
  focused = id
  listeners.forEach((notify) => notify())
}
const subscribe = (notify: () => void) => {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}

const spring = { type: 'spring', stiffness: 420, damping: 30 } as const

type TextLinkProps = Omit<HTMLMotionProps<'a'>, 'children'> & { children: ReactNode }

export function TextLink({ children, onFocus, onBlur, ...props }: TextLinkProps) {
  const reduceMotion = useReducedMotion()
  const id = useId()
  const isFocused = useSyncExternalStore(
    subscribe,
    () => focused === id,
    () => false,
  )
  const [hovered, setHovered] = useState(false)

  // hover and keyboard focus grow buds off the letters and warm the text (see LinkSprouts)
  const grown = useSpring(0, { stiffness: 70, damping: 18 })
  useEffect(() => {
    const target = hovered || isFocused ? 1 : 0
    if (reduceMotion) grown.jump(target)
    else grown.set(target)
  }, [hovered, isFocused, reduceMotion, grown])
  const color = useTransform(grown, [0, 1], ['#efeeec', '#f5dfba'])

  return (
    <motion.a
      {...props}
      className="text-link"
      data-text-link=""
      style={{ color }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) setFocused(id)
        onFocus?.(event)
      }}
      onBlur={(event) => {
        // moving to another link hands the highlight over; only clear it when focus leaves the set
        const next = event.relatedTarget
        if (!(next instanceof HTMLElement && next.hasAttribute('data-text-link'))) setFocused(null)
        onBlur?.(event)
      }}
      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
      transition={spring}
    >
      {isFocused && (
        <motion.span
          aria-hidden
          className="text-link-focus"
          layoutId="text-link-focus"
          initial={handedOver ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={reduceMotion ? { duration: 0 } : spring}
        />
      )}
      <LinkSprouts seed={typeof props.href === 'string' ? props.href : id} progress={grown} />
      {children}
    </motion.a>
  )
}
