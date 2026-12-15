import { parseXml, XmlElement } from '@rgrove/parse-xml';
import { DomUtils, parseDocument } from 'htmlparser2';

const feedURL = 'https://letterboxd.com/holopollock/rss/';

function child(parent: XmlElement, name: string) {
  return parent.children.find((node): node is XmlElement => node instanceof XmlElement && node.name === name);
}

function latestFilm(xml: string) {
  const { root } = parseXml(xml);
  const channel = root?.name === 'rss' && child(root, 'channel');
  const item = channel && child(channel, 'item');
  if (!item) return;

  const title = child(item, 'title')?.text.trim();
  const link = child(item, 'link')?.text.trim();
  if (!title || !link?.startsWith('https://letterboxd.com/')) return;

  // Letterboxd puts the poster inside HTML in the RSS description.
  const description = parseDocument(child(item, 'description')?.text ?? '');
  const poster = DomUtils.findOne(node => node.name === 'img', description);
  return {
    title,
    link: link.replace('https://letterboxd.com/holopollock/', 'https://letterboxd.com/'),
    image: poster?.attribs.src?.replace('0-600-0-900', '0-150-0-225') ?? '',
  };
}

export default {
  async fetch() {
    try {
      const response = await fetch(feedURL, { signal: AbortSignal.timeout(8000) });
      if (response.ok) {
        const film = latestFilm(await response.text());
        if (film) return Response.json(film);
      }
    } catch {
      // Keep network and XML parser details out of public errors.
    }
    return Response.json({ error: 'Bad Gateway' }, { status: 502 });
  },
};
