import { TextLink } from '@/components/text-link'
import { ArchBackground } from '@/components/arch-background'

export default function Home() {
  return (
    <main className="home">
      <ArchBackground />
      <div className="home-content">
        <header className="introduction">
          <h1><span className="intro-line intro-name">Ronish Rohan</span></h1>
          <p><span className="intro-line intro-role">Design engineer. AI engineer.</span></p>
          <p className="intro-description">
            <span className="intro-fragment"><span className="intro-line intro-about">I make coding agents feel like software you&apos;d want to use.</span></span>{' '}
            <span className="intro-fragment"><span className="intro-line intro-work">Now doing that at <TextLink href="https://orchestrator.inc/">Orchestrator</TextLink>.</span></span>{' '}
            <span className="intro-fragment"><span className="intro-line intro-previous">Previously a founding engineer at <TextLink href="https://ghost.ai">Ghost</TextLink>.</span></span>
          </p>
          <nav aria-label="Social links" className="social-links">
            <span className="intro-line intro-socials">
              <TextLink href="https://github.com/ronishrohan">GitHub</TextLink>
              <TextLink href="https://x.com/ronish1o">X</TextLink>
              <TextLink href="https://discord.com/users/769140296939470859">Discord</TextLink>
            </span>
          </nav>
        </header>
      </div>
    </main>
  )
}
