import type { APIRoute } from 'astro';
import { escape } from 'html-escaper';
import { feedItems } from '../lib/feed';
import { description, siteTitle } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  const items = await feedItems(site!);
  const feed = new URL('/feed.xml', site);
  // Keep the original Atom IDs (no trailing slash) so readers recognize old entries.
  const entries = items.map(item => `<entry>
    <title>${escape(item.title)}</title>
    <link href="${escape(item.url)}" rel="alternate" type="text/html"/>
    <published>${item.date}</published>
    <updated>${item.date}</updated>
    <id>${escape(item.id)}</id>
    <content type="html" xml:base="${escape(item.url)}">${escape(item.html)}</content>
    <author><name>${escape(item.author)}</name></author>
    <category term="${escape(item.category)}"/>
    <summary>${escape(item.description)}</summary>
    ${item.image ? `<media:thumbnail url="${escape(item.image)}"/>
    <media:content medium="image" url="${escape(item.image)}"/>` : ''}
  </entry>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <link href="${feed}" rel="self" type="application/atom+xml"/>
  <link href="${site}" rel="alternate" type="text/html"/>
  <updated>${new Date().toISOString()}</updated>
  <id>${feed}</id>
  <title>${escape(siteTitle)}</title>
  <subtitle>${escape(description)}</subtitle>
  ${entries.join('\n  ')}
</feed>`, { headers: { 'Content-Type': 'application/atom+xml' } });
};
