import { TextLink } from '@/components/text-link'
import { getAllPosts } from '@/lib/blog'

export default async function Home() {
  const posts = (await getAllPosts()).slice(0, 3)

  return (
    <main className="home">
      <div className="home-content">
        <header className="introduction">
          <h1 className="intro-clip"><span className="intro-line intro-name">Ronish Rohan</span></h1>
          <p className="intro-clip"><span className="intro-line intro-role">Design engineer. AI engineer.</span></p>
          <p className="intro-clip intro-description">
            <span className="intro-fragment"><span className="intro-line intro-about">I build things and care how they feel.</span></span>{' '}
            <span className="intro-fragment"><span className="intro-line intro-work">Now at <TextLink href="https://orchestrator.inc/">Orchestrator</TextLink>.</span></span>{' '}
            <span className="intro-fragment"><span className="intro-line intro-previous">Previously a founding engineer at <TextLink href="https://ghost.ai">Ghost</TextLink>.</span></span>
          </p>
          <nav aria-label="Social links" className="intro-clip social-links">
            <span className="intro-line intro-socials">
              <TextLink href="https://github.com/ronishrohan">GitHub</TextLink>
              <TextLink href="https://x.com/ronish1o">X</TextLink>
              <TextLink href="https://discord.com/users/769140296939470859">Discord</TextLink>
            </span>
          </nav>
        </header>

        {posts.length > 0 && (
          <section className="home-writing" aria-labelledby="writing-title">
            <div className="intro-divider" />
            <div className="intro-writing">
              <h2 id="writing-title">A little writing</h2>
              <ul>
                {posts.map((post) => (
                  <li key={post.slug}>
                    <TextLink href={`/blog/${post.slug}`}>{post.title}</TextLink>
                  </li>
                ))}
              </ul>
              <TextLink href="/blog" className="all-writing">All writing <span aria-hidden="true">↗</span></TextLink>
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
