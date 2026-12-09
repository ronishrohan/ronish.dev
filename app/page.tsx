import { Branch } from '@/components/branch'
import { FrameLink } from '@/components/frame-link'
import { formatPostDate, getAllPosts } from '@/lib/blog'

export default async function Home() {
  const posts = await getAllPosts()

  return (
    <main className="home">
      <Branch />
      <div className="home-content">
        <header className="introduction">
          <h1><span className="intro-line intro-name">Ronish</span></h1>
          <p><span className="intro-line intro-role">Engineer</span></p>
          <p className="intro-description">
            <span className="intro-fragment"><span className="intro-line intro-about">Making software feel better, one step at a time</span></span>
            <span className="intro-fragment"><span className="intro-line intro-work">Currently <FrameLink href="https://orchestrator.inc/">@Orchestrator</FrameLink></span></span>
            <span className="intro-fragment"><span className="intro-line intro-previous">Previously <FrameLink href="https://ghost.ai">@Ghost</FrameLink></span></span>
          </p>
          <nav aria-label="Social links" className="social-links">
            <span className="intro-line intro-socials">
              <FrameLink href="https://github.com/ronishrohan">GitHub</FrameLink>
              <FrameLink href="https://x.com/ronish1o">X</FrameLink>
              <FrameLink href="https://discord.com/users/769140296939470859">Discord</FrameLink>
            </span>
          </nav>
        </header>
        {posts.length > 0 && (
          <section aria-labelledby="writing-heading" className="home-writing">
            <h2 id="writing-heading"><span className="intro-line" style={{ animationDelay: '560ms' }}>Writing</span></h2>
            <ul>
              {posts.map((post, index) => (
                <li key={post.slug}>
                  {/* rows continue the intro stagger after the socials; the whole row, date included, is the link */}
                  <span className="intro-line" style={{ animationDelay: `${600 + index * 40}ms` }}>
                    <FrameLink className="home-post" href={`/blog/${post.slug}`}>
                      <span>{post.title}</span>
                      <time dateTime={post.date}>{formatPostDate(post.date)}</time>
                    </FrameLink>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  )
}
