import { getCollection, type CollectionEntry } from 'astro:content';
import readingTime from 'reading-time';

export type Post = CollectionEntry<'blog'> & { readingTime: string; minutes: number };

/** Published posts, newest first, with reading time attached. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts
    .map((p) => {
      const rt = readingTime(p.body ?? '');
      return Object.assign(p, { readingTime: rt.text, minutes: Math.max(1, Math.round(rt.minutes)) });
    })
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export function tagCounts(posts: Post[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const p of posts) for (const t of p.data.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export const postUrl = (p: { id: string }) => `/blog/${p.id}/`;
