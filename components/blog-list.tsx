import { FillLink } from './fill-link'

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
          <FillLink href={`/blog/${post.slug}`}>{post.title}</FillLink>
          <span>{post.date}</span>
        </li>
      ))}
    </ul>
  )
}
