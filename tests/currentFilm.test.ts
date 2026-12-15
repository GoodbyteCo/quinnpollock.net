import assert from 'node:assert/strict';
import { test } from 'node:test';
import currentFilm from '../api/currentFilm.ts';

function rss(items: string) {
  return `<rss version="2.0"><channel>${items}</channel></rss>`;
}

for (const [name, description, image] of [
  ['poster', '<p><img src="https://example.org/0-600-0-900.jpg" /></p>', 'https://example.org/0-150-0-225.jpg'],
  ['no poster', 'Just a review', ''],
  ['broken image', '<img src="', ''],
]) {
  test(`Letterboxd returns the latest film with ${name}`, async t => {
    const request = t.mock.method(globalThis, 'fetch', async () => new Response(rss(`
      <item>
        <title>Film &amp; Co, 2025 - ★★★½</title>
        <link>https://letterboxd.com/holopollock/film/example/</link>
        <description><![CDATA[${description}]]></description>
      </item>
      <item><title>Previous</title></item>`)));
    const response = await currentFilm.fetch();
    const [url, options] = request.mock.calls[0].arguments;
    assert.equal(String(url), 'https://letterboxd.com/holopollock/rss/');
    assert.ok(options?.signal instanceof AbortSignal);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type')?.split(';')[0], 'application/json');
    assert.deepEqual(await response.json(), {
      title: 'Film & Co, 2025 - ★★★½', link: 'https://letterboxd.com/film/example/', image,
    });
  });
}

const failures = {
  'network error': () => { throw new Error('connection failed'); },
  'HTTP error': () => new Response('private provider details', { status: 503 }),
  'invalid feed': () => new Response('invalid feed'),
  'empty feed': () => new Response(rss('')),
  'incomplete item': () => new Response(rss('<item><title>Film</title></item>')),
  'invalid link': () => new Response(rss('<item><title>Film</title><link>https://letterboxd.com.example.org/</link></item>')),
};

for (const [name, reply] of Object.entries(failures)) {
  test(`Letterboxd returns a generic 502 on ${name}`, async t => {
    t.mock.method(globalThis, 'fetch', async () => reply());
    const response = await currentFilm.fetch();
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: 'Bad Gateway' });
  });
}
