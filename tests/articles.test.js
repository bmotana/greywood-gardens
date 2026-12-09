import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequestGet as getArticles } from '../functions/api/articles.js';
import { onRequestGet as getArticle } from '../functions/api/article/[slug].js';
import { onRequestGet as getCategories } from '../functions/api/categories.js';
import { onRequestGet as getFeaturedArticles } from '../functions/api/featured-articles.js';

function createDatabase({ allResults = [], firstResult = null } = {}) {
  const calls = { sql: null, bindings: [], all: false, first: false };
  return {
    calls,
    prepare(sql) {
      calls.sql = sql;
      return {
        bind(...values) {
          calls.bindings = values;
          return this;
        },
        async all() {
          calls.all = true;
          return { results: allResults };
        },
        async first() {
          calls.first = true;
          return firstResult;
        },
      };
    },
  };
}

test('GET featured articles returns featured rows with a public cache header', async () => {
  const articles = [
    {
      id: 1,
      slug: 'spring-planting',
      title: 'Spring planting',
      excerpt: 'A guide to spring planting.',
      category: 'Seasonal',
      image: 'Tulip',
      readTime: '8 min read',
      publishedAt: '2026-03-01',
    },
  ];
  const database = createDatabase({ allResults: articles });

  const response = await getFeaturedArticles({ env: { GARDEN_DB: database } });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), articles);
  assert.equal(response.headers.get('Cache-Control'), 'public, max-age=300');
  assert.equal(database.calls.all, true);
  assert.match(database.calls.sql, /WHERE\s+featured\s*=\s*1/);
  assert.match(database.calls.sql, /ORDER BY\s+published_at DESC, id DESC/);
  assert.match(database.calls.sql, /LIMIT 4/);
  assert.match(database.calls.sql, /read_time AS readTime/);
  assert.match(database.calls.sql, /published_at AS publishedAt/);
});

test('GET featured articles returns an empty JSON array when no articles are featured', async () => {
  const response = await getFeaturedArticles({ env: { GARDEN_DB: createDatabase() } });

  assert.deepEqual(await response.json(), []);
  assert.match(response.headers.get('Content-Type'), /application\/json/);
});

test('GET featured articles propagates database errors for the runtime to handle', async () => {
  const failure = new Error('database unavailable');
  const database = {
    prepare() {
      return { all: async () => { throw failure; } };
    },
  };

  await assert.rejects(
    getFeaturedArticles({ env: { GARDEN_DB: database } }),
    (error) => error === failure,
  );
});

test('GET article returns full article content for the requested slug', async () => {
  const article = {
    slug: 'spring-planting',
    title: 'Spring planting',
    excerpt: 'A guide to spring planting.',
    category: 'Seasonal',
    readTime: '8 min read',
    publishedAt: '2026-03-01',
    content: 'Article body',
  };
  const database = createDatabase({ firstResult: article });

  const response = await getArticle({
    env: { GARDEN_DB: database },
    params: { slug: 'spring-planting' },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), article);
  assert.equal(response.headers.get('Cache-Control'), 'public, max-age=300');
  assert.equal(database.calls.first, true);
  assert.deepEqual(database.calls.bindings, ['spring-planting']);
  assert.match(database.calls.sql, /WHERE\s+slug\s*=\s*\?/);
  assert.match(database.calls.sql, /content/);
});

test('GET article returns 404 when the slug does not exist', async () => {
  const response = await getArticle({
    env: { GARDEN_DB: createDatabase() },
    params: { slug: 'missing-article' },
  });

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'Article not found' });
});

test('GET article propagates database errors for the runtime to handle', async () => {
  const failure = new Error('database unavailable');
  const database = {
    prepare() {
      return { bind() { return this; }, first: async () => { throw failure; } };
    },
  };

  await assert.rejects(
    getArticle({ env: { GARDEN_DB: database }, params: { slug: 'spring-planting' } }),
    (error) => error === failure,
  );
});

test('GET articles returns all published articles when no category is selected', async () => {
  const articles = [{ id: 1, slug: 'composting-101', category: 'Sustainability' }];
  const database = createDatabase({ allResults: articles });
  const response = await getArticles({
    env: { GARDEN_DB: database },
    request: new Request('https://example.com/api/articles'),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), articles);
  assert.equal(response.headers.get('Cache-Control'), 'public, max-age=300');
  assert.equal(database.calls.all, true);
  assert.deepEqual(database.calls.bindings, []);
  assert.doesNotMatch(database.calls.sql, /WHERE\s+category/);
});

test('GET articles safely filters by the requested category', async () => {
  const articles = [{ id: 1, slug: 'composting-101', category: 'Sustainability' }];
  const database = createDatabase({ allResults: articles });
  const response = await getArticles({
    env: { GARDEN_DB: database },
    request: new Request('https://example.com/api/articles?category=Sustainability'),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), articles);
  assert.deepEqual(database.calls.bindings, ['Sustainability']);
  assert.match(database.calls.sql, /WHERE\s+category\s*=\s*\?/);
});

test('GET categories returns database category names and live article counts', async () => {
  const categories = [
    { category: 'Sustainability', count: 1 },
    { category: 'Wildlife', count: 1 },
  ];
  const database = createDatabase({ allResults: categories });
  const response = await getCategories({ env: { GARDEN_DB: database } });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), categories);
  assert.equal(response.headers.get('Cache-Control'), 'public, max-age=300');
  assert.match(database.calls.sql, /GROUP BY\s+category/);
  assert.match(database.calls.sql, /COUNT\(\*\) AS count/);
});
