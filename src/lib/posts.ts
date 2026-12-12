import { getCollection } from 'astro:content';

export const categories = { ideas: 'Ideas', projects: 'Projects' };
export type Category = keyof typeof categories;

export async function getPosts(category?: Category) {
  const posts = await getCollection('posts', ({ id }) => !category || id.startsWith(category + '/'));
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function formatDate(date: Date) {
  const months = ['Jan.', 'Feb.', 'Mar.', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
  const day = date.getUTCDate();
  const ordinal = new Intl.PluralRules('en', { type: 'ordinal' }).select(day);
  const suffix = ordinal === 'one' ? 'st' : ordinal === 'two' ? 'nd' : ordinal === 'few' ? 'rd' : 'th';
  return `${months[date.getUTCMonth()]} ${day}${suffix}, ${date.getUTCFullYear()}`;
}

// Titles and summaries can contain inline formatting, e.g. the Limetown review.
export function plainText(html: string) {
  return html.replace(/<[^>]*>/g, '');
}
