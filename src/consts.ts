// Site-wide config. Edit these once and they propagate everywhere.

export const SITE = {
  title: 'Martins Ngene',
  name: 'Martins Ngene',
  role: 'Senior Full Stack Engineer',
  tagline: 'Engineering notes on systems that run without me.',
  description:
    'Engineering notes by Martins Ngene on distributed systems, automation pipelines and applied AI: how production systems actually get built, what broke, and what I would do differently.',
  url: 'https://blog.iammartins.com',
  portfolio: 'https://iammartins.com',
  author: 'Martins Ngene',
  email: 'martinsngene.dev@gmail.com',
  twitter: '@martins_ngene',
  locale: 'en',
} as const;

export const SOCIALS = [
  { label: 'Portfolio', handle: 'iammartins.com', href: 'https://iammartins.com' },
  { label: 'GitHub', handle: 'martins-ngene', href: 'https://github.com/martins-ngene' },
  { label: 'LinkedIn', handle: 'in/martins-ngene', href: 'https://www.linkedin.com/in/martins-ngene/' },
  { label: 'X', handle: '@martins_ngene', href: 'https://x.com/martins_ngene' },
] as const;

export const NAV = [
  { label: 'Writing', href: '/blog' },
  { label: 'Topics', href: '/tags' },
  { label: 'About', href: '/about' },
  { label: 'Portfolio', href: 'https://iammartins.com', external: true },
] as const;

// A stable, git-like short hash for a post id, used as its "commit" in lists.
export function shortHash(id: string): string {
  let h = 5381;
  for (let i = 0; i < id.length; i++) h = ((h << 5) + h + id.charCodeAt(i)) >>> 0;
  return h.toString(16).padStart(7, '0').slice(0, 7);
}
