export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="blog-shell">
      <nav className="blog-nav" aria-label="Writing navigation">
        <a href="/">Home</a>
        <a href="/blog">Writing</a>
      </nav>
      {children}
    </main>
  )
}
