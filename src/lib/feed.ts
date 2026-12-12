import { getPosts, plainText } from './posts';

export async function feedItems(site: URL) {
  const posts = await getPosts();
  return posts.slice(0, 10).map(({ id, data, rendered }) => {
    if (!rendered) throw new Error(`Missing feed content for ${id}`);
    return {
      id: new URL(id, site).href,
      url: new URL(`${id}/`, site).href,
      category: id.split('/')[0],
      title: plainText(data.title),
      author: data.author,
      description: data.description,
      date: data.date.toISOString(),
      image: data.image && new URL(data.image, site).href,
      html: rendered.html,
    };
  });
}
