import { DevelopLink } from './develop-link'

interface Post {
  slug: string
  title: string
  date: string
}

export function BlogList({ posts }: { posts: Post[] }) {
  return (
    <ul className="writing-index">
      {posts.map((post) => (
        <li key={post.slug}>
          <DevelopLink href={`/blog/${post.slug}`}>{post.title}</DevelopLink>
          <span>{post.date}</span>
        </li>
      ))}
    </ul>
  )
}
