'use client'

import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion'

export function TextLink({ children, ...props }: HTMLMotionProps<'a'>) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.a
      {...props}
      whileHover={reduceMotion ? undefined : { y: -2 }}
      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
    >
      {children}
    </motion.a>
  )
}
