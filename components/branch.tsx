import type { CSSProperties } from 'react'
import { along, from, pencil, seeded, type Curve, type Head } from '@/components/sketch'

// A sketched branch in the background, growing leftward (laid out left-to-right
// and mirrored in CSS). Each stroke draws itself once the intro text has
// settled (see .branch in globals.css): stems from the root, branches as their
// parent's tip passes, heads as their stem arrives.

// two long stems enter as a pair; the rest branch off them
const upper: Curve = [[-30, 235], [260, 330], [560, 520], [930, 335]]
const lower: Curve = [[-30, 262], [300, 400], [700, 560], [1010, 515]]
const middle = from(along(lower, 0.28), [180, 90], [720, 640], [905, 705])
const diagonal = from(along(upper, 0.3), [160, 190], [820, 1000], [1105, 1085])
const drop = from(along(diagonal, 0.45), [40, 130], [610, 1130], [575, 1240])
const tail = from(along(diagonal, 0.62), [60, 110], [930, 1190], [955, 1262])

const STEMS = [
  { curve: upper, strands: 3, starts: 0, spans: 0.55 },
  { curve: lower, strands: 2, starts: 0, spans: 0.52 },
  { curve: middle, strands: 2, starts: 0.15, spans: 0.33 },
  { curve: diagonal, strands: 3, starts: 0.17, spans: 0.5 },
  { curve: drop, strands: 2, starts: 0.4, spans: 0.26 },
  { curve: tail, strands: 2, starts: 0.48, spans: 0.24 },
]

const HEADS: Head[] = [
  { node: [930, 335], at: [1030, 185], rx: 105, ry: 105, florets: 19, starts: 0.52 },
  { node: [1010, 515], at: [1090, 455], rx: 65, ry: 60, florets: 8, starts: 0.5 },
  { node: [905, 705], at: [985, 790], rx: 145, ry: 135, florets: 28, starts: 0.46 },
  { node: [575, 1240], at: [670, 1285], rx: 200, ry: 48, florets: 17, starts: 0.64 },
  { node: [1000, 625], at: [1095, 640], rx: 60, ry: 50, florets: 6, starts: 0.56 },
  { node: [1105, 1085], at: [1135, 1125], rx: 45, ry: 40, florets: 6, starts: 0.66 },
  { node: [955, 1262], at: [990, 1300], rx: 48, ry: 30, florets: 6, starts: 0.7 },
]

const STROKES = (() => {
  const { stem, joint, head } = pencil(seeded(11))
  return [
    ...STEMS.flatMap(({ curve, strands, starts, spans }) => [...stem(curve, strands, starts, spans), ...(starts > 0 ? [joint(curve[0], starts)] : [])]),
    ...HEADS.flatMap(head),
  ]
})()

export function Branch() {
  return (
    <svg className="branch" viewBox="0 0 1200 1350" aria-hidden>
      {STROKES.map((stroke, index) => (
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
