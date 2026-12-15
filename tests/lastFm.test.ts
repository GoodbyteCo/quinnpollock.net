import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import lastFm from '../api/lastFm.ts';

const key = 'dummy+key&value';
const song = { name: 'Song', url: 'https://www.last.fm/music/song' };

beforeEach(() => {
  process.env.LAST_FM_KEY = ` ${key} `;
});

test('Last.fm requests one track and returns the playing song with large artwork', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({
    recenttracks: {
      track: [{
        ...song,
        artist: { '#text': 'Artist' },
        album: { '#text': 'Album' },
        '@attr': { nowplaying: 'true' },
        image: [{ size: 'small', '#text': 'small.jpg' }, { size: 'large', '#text': 'large.jpg' }],
      }, { name: 'Previous' }],
    },
  }));

  const response = await lastFm.fetch();
  assert.equal(request.mock.callCount(), 1);
  const [input, options] = request.mock.calls[0].arguments;
  const url = new URL(String(input));
  assert.equal(url.origin + url.pathname, 'https://ws.audioscrobbler.com/2.0/');
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    method: 'user.getrecenttracks', user: 'holopollock', api_key: key, format: 'json', limit: '1',
  });
  assert.equal(options?.redirect, 'error');
  assert.ok(options?.signal instanceof AbortSignal);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type')?.split(';')[0], 'application/json');
  assert.deepEqual(await response.json(), {
    ...song, artist: 'Artist', album: 'Album', albumArt: 'large.jpg', isPlaying: true,
  });
});

test('Last.fm supplies defaults for missing metadata and a finished track', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ recenttracks: { track: [song] } }));
  assert.deepEqual(await (await lastFm.fetch()).json(), {
    ...song, artist: '', album: '', albumArt: '', isPlaying: false,
  });
});

test('Last.fm fails before making a request without a key', async t => {
  process.env.LAST_FM_KEY = ' ';
  const request = t.mock.method(globalThis, 'fetch', async () => new Response());
  const response = await lastFm.fetch();
  assert.equal(request.mock.callCount(), 0);
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: 'Internal Server Error' });
});

const failures = {
  'network error': () => { throw new Error(key); },
  redirect: () => Response.redirect('https://example.org/'),
  'HTTP error': () => Response.json({ recenttracks: { track: [song] } }, { status: 403 }),
  'API error': () => Response.json({ error: 10, message: key, recenttracks: { track: [song] } }),
  'invalid JSON': () => new Response('{"recenttracks":'),
  'missing tracks': () => Response.json({}),
  'empty tracks': () => Response.json({ recenttracks: { track: [] } }),
  'null track': () => Response.json({ recenttracks: { track: [null] } }),
  'empty title': () => Response.json({ recenttracks: { track: [{ ...song, name: '' }] } }),
  'insecure link': () => Response.json({ recenttracks: { track: [{ ...song, url: 'http://example.org' }] } }),
};

for (const [name, reply] of Object.entries(failures)) {
  test(`Last.fm returns a generic 502 on ${name}`, async t => {
    t.mock.method(globalThis, 'fetch', async () => reply());
    const response = await lastFm.fetch();
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: 'Bad Gateway' });
  });
}
