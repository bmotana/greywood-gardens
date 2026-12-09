/** Return all published article cards, optionally filtered by exact category. */
export async function onRequestGet({ env, request }) {
  const category = new URL(request.url).searchParams.get('category');
  const query = `SELECT id, slug, title, excerpt, category, image,
                        read_time AS readTime, published_at AS publishedAt
                 FROM articles
                 ${category ? 'WHERE category = ?' : ''}
                 ORDER BY published_at DESC, id DESC`;
  const statement = env.GARDEN_DB.prepare(query);
  const { results } = await (category ? statement.bind(category) : statement).all();

  return Response.json(results, {
    headers: { 'Cache-Control': 'public, max-age=300' },
  });
}
