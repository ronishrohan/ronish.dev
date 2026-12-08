import type { Metadata } from 'next'
import { LabLink, type Variant } from './lab-link'
import './lab.css'

// Temporary comparison page for the link hover: four candidates on the real
// links, to hover and choose between. Not linked from the site.

export const metadata: Metadata = {
  title: 'Hover lab',
  robots: { index: false, follow: false },
}

const VARIANTS: { variant: Variant; name: string; about: string }[] = [
  { variant: 'end', name: 'A · Bloom at the end', about: 'A flower grows up from the baseline after the last letter, like a punctuation mark.' },
  { variant: 'letter', name: 'B · Letter in bloom', about: 'The roundest letter becomes the heart of a flower: petals open around it.' },
  { variant: 'sprout', name: 'C · Letters sprout', about: 'Buds come up off the tops of a few letters, left to right, and the text warms.' },
  { variant: 'cursor', name: 'D · Cursor bloom', about: 'A flower blooms on the letter under the pointer, then rides the tops of the letters after it.' },
]

export default function HoverLab() {
  return (
    <main className="lab">
      <h1 className="lab-title">Link hover: four candidates</h1>
      <p className="lab-note">Hover or tab to each link. Same links as the homepage, same pencil as its flowers.</p>
      <div className="lab-grid">
        {VARIANTS.map(({ variant, name, about }) => (
          <section key={variant} className="lab-card">
            <h2 className="lab-name">{name}</h2>
            <p className="lab-about">{about}</p>
            <div className="lab-set">
              <span className="lab-line">Currently <LabLink variant={variant} href="https://orchestrator.inc/">@Orchestrator</LabLink></span>
              <span className="lab-line">Previously <LabLink variant={variant} href="https://ghost.ai">@Ghost</LabLink></span>
              <nav className="lab-socials" aria-label={`Social links, ${name}`}>
                <LabLink variant={variant} href="https://github.com/ronishrohan">GitHub</LabLink>
                <LabLink variant={variant} href="https://x.com/ronish1o">X</LabLink>
                <LabLink variant={variant} href="https://discord.com/users/769140296939470859">Discord</LabLink>
              </nav>
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}
