/** Return article categories and their live counts from D1. */
export async function onRequestGet({ env }) {
  const { results } = await env.GARDEN_DB
    .prepare(
      `SELECT category, COUNT(*) AS count
       FROM articles
       GROUP BY category
       ORDER BY category ASC`
    )
    .all();

  return Response.json(results, {
    headers: { 'Cache-Control': 'public, max-age=300' },
  });
}
