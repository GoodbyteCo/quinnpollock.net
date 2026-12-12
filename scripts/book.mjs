import { writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

const usage = 'Usage: npm run book -- "Title or ISBN" ["Author"] [--editors] [--url https://…]';

async function get(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'quinnpollock.net book updater (https://quinnpollock.net/)' },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Could not load ${url} (HTTP ${response.status}).`);
  return response;
}

// Ignore punctuation and accents, but don't mistake a sequel for the book.
function normalize(text) {
  return text.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

async function findBook(query, author) {
  const digits = query.replace(/[- ]/g, '').toUpperCase();
  const isbn = /^(?:97[89]\d{10}|\d{9}[\dX])$/.test(digits);
  const params = new URLSearchParams({
    ...(isbn ? { isbn: digits } : { title: query }),
    fields: 'key,title,author_name,cover_i',
    limit: '25',
  });
  if (author) params.set('author', author);

  const search = await get(`https://openlibrary.org/search.json?${params}`);
  const { docs } = await search.json();
  const matches = docs.filter(book => book.title && (isbn || normalize(book.title) === normalize(query)));
  if (!matches.length) throw new Error('No exact match. Check the title and author or try the ISBN.');

  // Open Library sometimes lists the same work twice under the same author.
  const authors = new Map();
  for (const book of matches) {
    if (book.author_name?.length) {
      const names = book.author_name.join(' & ');
      authors.set(normalize(names), names);
    }
  }
  if (!authors.size) throw new Error('No author listed. Try another edition or ISBN.');
  if (authors.size > 1) {
    throw new Error(`Multiple matches. Add the author or use an ISBN:\n${[...authors.values()].join('\n')}`);
  }

  const book = matches.find(book => book.author_name?.length && (isbn || book.cover_i > 0));
  if (!book) throw new Error('No cover found. Try the ISBN of a different edition.');
  // An ISBN identifies a specific edition, which may have a different cover.
  return { book, cover: isbn ? `isbn/${digits}` : `id/${book.cover_i}` };
}

async function update() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { editors: { type: 'boolean' }, url: { type: 'string' }, help: { type: 'boolean' } },
  });
  if (values.help) return console.log(usage);
  const [query, author] = positionals.map(value => value.trim());
  if (!query || positionals.length > 2) throw new Error(usage);
  if (values.url !== undefined && new URL(values.url).protocol !== 'https:') {
    throw new Error('Use an HTTPS link for the book.');
  }

  const { book, cover } = await findBook(query, author);
  const image = await get(`https://covers.openlibrary.org/b/${cover}-M.jpg?default=false`);
  const jpeg = await image.bytes();
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8 || jpeg.at(-2) !== 0xff || jpeg.at(-1) !== 0xd9) {
    throw new Error('Invalid cover image. Try another edition.');
  }

  const data = {
    title: book.title,
    credit: (values.editors ? 'Edited by ' : '') + book.author_name.join(' & '),
    url: values.url ?? `https://openlibrary.org${book.key}`,
  };
  // Only replace the current book after both lookups have succeeded.
  await writeFile('src/data/book.jpg', jpeg);
  await writeFile('src/data/book.json', JSON.stringify(data, null, 2) + '\n');
  console.log(`Updated “I just read” — ${data.title} · ${data.credit}\n${data.url}`);
}

update().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
