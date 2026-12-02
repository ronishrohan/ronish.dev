import { TextLink } from '@/components/text-link'

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="blog-shell">
      <nav className="blog-nav" aria-label="Writing navigation">
        <TextLink href="/">Home</TextLink>
        <TextLink href="/blog">Writing</TextLink>
      </nav>
      {children}
    </main>
  )
}
