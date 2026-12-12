import type { APIRoute } from 'astro';
import { escape } from 'html-escaper';
import { categories, getPosts } from '../lib/posts';

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts();
  const pages = [
    '/', '/404/', '/rss/',
    ...Object.keys(categories).map(category => `/${category}/`),
    '/assets/PDFS/GNDS 335 Layout.pdf', '/assets/PDFS/Khilh.pdf',
  ];
  const url = (path: string, date?: Date) =>
    `<url><loc>${escape(new URL(path, site).href)}</loc>${date ? `<lastmod>${date.toISOString()}</lastmod>` : ''}</url>`;
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${posts.map(post => url(`/${post.id}/`, post.data.date)).join('\n  ')}
  ${pages.map(page => url(page)).join('\n  ')}
</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
};
