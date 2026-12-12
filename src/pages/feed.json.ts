import type { APIRoute } from 'astro';
import { feedItems } from '../lib/feed';
import { author, description, siteTitle } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  const items = await feedItems(site!);
  return Response.json({
    version: 'https://jsonfeed.org/version/1',
    title: siteTitle,
    description,
    home_page_url: site,
    feed_url: new URL('/feed.json', site),
    author: { name: author },
    icon: new URL('/assets/images/apple_touch_logo.png', site),
    favicon: new URL('/assets/images/favicon-32x32.png', site),
    user_comment: 'This feed allows you to read the posts from this site in any feed reader that supports the JSON Feed format.',
    items: items.map(item => ({
      id: item.url,
      url: item.url,
      title: item.title,
      author: { name: item.author },
      content_html: item.html,
      date_published: item.date,
    })),
  });
};
