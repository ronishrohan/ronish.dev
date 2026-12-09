'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { growBranch } from '@/components/grow-branch'
import { seeded, type Stroke } from '@/components/sketch'

// A sketched branch in the background, grown fresh on every load (see growBranch), laid
// out left-to-right and mirrored in CSS. It's grown after mount, so the server sends an
// empty svg and there's nothing to mismatch on hydration. Each stroke draws itself once the
// intro text has settled (see .branch in globals.css); --late-by takes off the time already
// spent before mount, so the drawing keeps in step with the intro however long hydration took.
export function Branch() {
  const [grown, setGrown] = useState<{ strokes: Stroke[]; lateBy: number } | null>(null)

  useEffect(() => {
    const painted = performance.getEntriesByName('first-contentful-paint')[0]?.startTime
    setGrown({
      strokes: growBranch(seeded(Math.floor(Math.random() * 2 ** 32))),
      lateBy: painted === undefined ? 0 : Math.max(performance.now() - painted, 0),
    })
  }, [])

  return (
    <svg
      className="branch"
      viewBox="0 0 1200 1350"
      aria-hidden
      style={grown ? ({ '--late-by': `${Math.round(grown.lateBy)}ms` } as CSSProperties) : undefined}
    >
      {grown?.strokes.map((stroke, index) => (
        <path
          key={index}
          d={stroke.d}
          pathLength={1}
          className={stroke.faint ? 'branch-faint' : undefined}
          style={{ '--starts': stroke.starts.toFixed(3), '--spans': stroke.spans.toFixed(3) } as CSSProperties}
        />
      ))}
    </svg>
  )
}
