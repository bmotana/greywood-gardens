/** Return the published content for one article slug. */
export async function onRequestGet({ env, params }) {
  const slug = String(params.slug || '');
  const article = await env.GARDEN_DB
    .prepare(
      `SELECT slug, title, excerpt, category,
              read_time AS readTime, published_at AS publishedAt, content
       FROM articles
       WHERE slug = ?`
    )
    .bind(slug)
    .first();

  if (!article) {
    return Response.json({ error: 'Article not found' }, { status: 404 });
  }

  return Response.json(article, {
    headers: { 'Cache-Control': 'public, max-age=300' },
  });
}
