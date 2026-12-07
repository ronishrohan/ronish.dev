// Overlapping ink rings in the background. Each ring is a plain stroked circle
// or part of one; the filter blurs them together and thresholds the result, so
// the line stays thin on its own and pools into webs wherever two rings cross.
// A little turbulence roughens the edge like a dry pen. Static.

type Ring = { cx: number; cy: number; rx: number; ry?: number; turn?: number; arc?: number; from?: number }

// arc: how much of the ring is drawn (0-100), from: where it starts
const RINGS: Ring[] = [
  { cx: 850, cy: 250, rx: 245, ry: 232 },
  { cx: 640, cy: 480, rx: 118, arc: 62, from: 30 },
  { cx: 1010, cy: 600, rx: 150, ry: 170, arc: 58, from: 70 },
  { cx: 790, cy: 600, rx: 205, ry: 150, turn: 12 },
  { cx: 290, cy: 890, rx: 330, arc: 60, from: 58 },
  { cx: 360, cy: 1150, rx: 250, arc: 78, from: 34 },
  { cx: 560, cy: 1010, rx: 150, ry: 290, turn: -8, arc: 46, from: 88 },
  { cx: 960, cy: 890, rx: 120, arc: 40, from: 60 },
]

export function InkRings() {
  return (
    <svg className="ink-rings" viewBox="0 0 1200 1400" aria-hidden>
      <defs>
        <filter id="ink-rings-pool" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="soft" />
          <feColorMatrix in="soft" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 60 -16.2" result="pooled" />
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="4" result="grit" />
          <feDisplacementMap in="pooled" in2="grit" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <g filter="url(#ink-rings-pool)" className="ink-rings-line">
        {RINGS.map((ring, index) => (
          <ellipse
            key={index}
            cx={ring.cx}
            cy={ring.cy}
            rx={ring.rx}
            ry={ring.ry ?? ring.rx}
            pathLength={100}
            strokeDasharray={ring.arc ? `${ring.arc} ${100 - ring.arc}` : undefined}
            strokeDashoffset={ring.from ? -ring.from : undefined}
            transform={ring.turn ? `rotate(${ring.turn} ${ring.cx} ${ring.cy})` : undefined}
          />
        ))}
      </g>
    </svg>
  )
}
