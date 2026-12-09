/** Cloudflare Pages Function used by the homepage to load featured articles. */
export async function onRequestGet({ env }) {
  const { results } = await env.GARDEN_DB
    .prepare(
      `SELECT id, slug, title, excerpt, category, image,
              read_time AS readTime, published_at AS publishedAt
       FROM articles
       WHERE featured = 1
       ORDER BY published_at DESC, id DESC
       LIMIT 4`
    )
    .all();

  return Response.json(results, {
    headers: {
      'Cache-Control': 'public, max-age=300',
    },
  });
}
