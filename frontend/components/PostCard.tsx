import Link from "next/link";

import type { Post } from "@/lib/api";

export default function PostCard({ post, readMore }: { post: Post; readMore: string }) {
  return (
    <article className="flex flex-col rounded-xl border border-gray-100 p-5 shadow-sm">
      <h3 className="text-lg font-semibold">{post.title}</h3>
      {post.excerpt && <p className="mt-2 line-clamp-3 text-sm text-gray-600">{post.excerpt}</p>}
      <Link href={`/artikel/${post.slug}`} className="mt-4 text-sm font-semibold text-brand">
        {readMore} →
      </Link>
    </article>
  );
}
