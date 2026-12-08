import { Branch } from '@/components/branch'
import { TextLink } from '@/components/text-link'

export default function Home() {
  return (
    <main className="home">
      <Branch />
      <div className="home-content">
        <header className="introduction">
          <h1><span className="intro-line intro-name">Ronish</span></h1>
          <p><span className="intro-line intro-role">Engineer</span></p>
          <p className="intro-description">
            <span className="intro-fragment"><span className="intro-line intro-about">Making software feel better, one step at a time</span></span>
            <span className="intro-fragment"><span className="intro-line intro-work">Currently <TextLink href="https://orchestrator.inc/">@Orchestrator</TextLink></span></span>
            <span className="intro-fragment"><span className="intro-line intro-previous">Previously <TextLink href="https://ghost.ai">@Ghost</TextLink></span></span>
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
