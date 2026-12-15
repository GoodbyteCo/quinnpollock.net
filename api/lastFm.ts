import { z } from 'zod';

const text = z.object({ '#text': z.string().nullish() }).nullish();
const track = z.object({
  name: z.string().min(1),
  url: z.url({ protocol: /^https$/ }),
  artist: text,
  album: text,
  image: z.array(z.object({ size: z.string(), '#text': z.string() })).nullish(),
  '@attr': z.object({ nowplaying: z.string().optional() }).nullish(),
});
const recentTracks = z.object({
  error: z.literal(0).optional(),
  // Last.fm can include the previous track alongside a now-playing track.
  recenttracks: z.object({ track: z.tuple([track], z.unknown()) }),
});

export default {
  async fetch() {
    const key = process.env.LAST_FM_KEY?.trim();
    if (!key) return Response.json({ error: 'Internal Server Error' }, { status: 500 });

    const url = new URL('https://ws.audioscrobbler.com/2.0/');
    url.search = new URLSearchParams({
      method: 'user.getrecenttracks',
      user: 'holopollock',
      api_key: key,
      format: 'json',
      limit: '1',
    }).toString();

    try {
      // The query includes the key. Never follow redirects or expose fetch errors.
      const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(8000) });
      if (response.status === 200) {
        const { recenttracks } = recentTracks.parse(await response.json());
        const [song] = recenttracks.track;
        return Response.json({
          name: song.name,
          artist: song.artist?.['#text'] ?? '',
          album: song.album?.['#text'] ?? '',
          albumArt: song.image?.find(image => image.size === 'large')?.['#text'] ?? '',
          url: song.url,
          isPlaying: song['@attr']?.nowplaying === 'true',
        });
      }
    } catch {
      // Network, JSON and schema errors all use the same public response.
    }
    return Response.json({ error: 'Bad Gateway' }, { status: 502 });
  },
};
