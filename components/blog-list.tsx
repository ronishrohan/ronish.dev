import { TextLink } from './text-link'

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
          <TextLink href={`/blog/${post.slug}`}>{post.title}</TextLink>
          <span>{post.date}</span>
        </li>
      ))}
    </ul>
  )
}
