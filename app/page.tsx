import { Branch } from '@/components/branch'
import { DevelopLink } from '@/components/develop-link'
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
            <span className="intro-fragment"><span className="intro-line intro-work">Currently <DevelopLink href="https://orchestrator.inc/">@Orchestrator</DevelopLink></span></span>
            <span className="intro-fragment"><span className="intro-line intro-previous">Previously <DevelopLink href="https://ghost.ai">@Ghost</DevelopLink></span></span>
          </p>
          <nav aria-label="Social links" className="social-links">
            <span className="intro-line intro-socials">
              <DevelopLink href="https://github.com/ronishrohan">GitHub</DevelopLink>
              <DevelopLink href="https://x.com/ronish1o">X</DevelopLink>
              <DevelopLink href="https://discord.com/users/769140296939470859">Discord</DevelopLink>
            </span>
          </nav>
        </header>
        {posts.length > 0 && (
          <section aria-labelledby="writing-heading" className="home-writing">
            <h2 id="writing-heading"><span className="intro-line" style={{ animationDelay: '560ms' }}>Writing</span></h2>
            <ul>
              {posts.map((post, index) => (
                <li key={post.slug}>
                  {/* rows continue the intro stagger after the socials */}
                  <span className="intro-line home-post" style={{ animationDelay: `${600 + index * 40}ms` }}>
                    <DevelopLink href={`/blog/${post.slug}`}>{post.title}</DevelopLink>
                    <time dateTime={post.date}>{formatPostDate(post.date)}</time>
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
