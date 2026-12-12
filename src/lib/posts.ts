import { getCollection } from 'astro:content';

export const categories = { ideas: 'Ideas', projects: 'Projects' };
export type Category = keyof typeof categories;

export async function getPosts(category?: Category) {
  const posts = await getCollection('posts', ({ id }) => !category || id.startsWith(category + '/'));
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

const displayDate = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatDate(date: Date) {
  return displayDate.format(date);
}

// Titles and summaries can contain inline formatting, e.g. the Limetown review.
export function plainText(html: string) {
  return html.replace(/<[^>]*>/g, '');
}
