# Greywood Gardens

Greywood Gardens is a React and Vite gardening website deployed on Cloudflare. Featured articles and full article pages are served from Cloudflare D1.

## Project structure

- `src/` contains the React site. The homepage shows featured articles, and each article has a page at `/articles/:slug`.
- `functions/api/featured-articles.js` serves `GET /api/featured-articles` for the homepage.
- `functions/api/article/[slug].js` serves `GET /api/article/:slug` with an article's full content.
- `functions/api/articles.js` redirects the legacy `/api/articles` path to the homepage.
- `migrations/` contains the D1 schema, seed articles, and full article content.
- `tests/articles.test.js` covers the article API handlers.

## Requirements

- Node.js and npm
- A Cloudflare account for deployment and the remote D1 database

This is a Node.js project; it does not require Python or a `requirements.txt` file.

## Local development

Install dependencies and start the Vite development server:

```sh
npm install
npm run dev
```

The Cloudflare Vite plugin is configured in `vite.config.js`. For local D1-backed API requests, configure the local Wrangler environment and apply the migrations to a local D1 database as described in Cloudflare's D1 documentation.

## D1 setup and deployment

The database is named `garden_db`. In the Cloudflare Pages project settings, bind that D1 database to the Pages Functions runtime using the variable name `GARDEN_DB`.

Apply migrations in order to the remote database:

```sh
npx wrangler d1 migrations apply garden_db --remote
```

Deploy the site and Pages Functions with:

```sh
npm run deploy
```

The D1 binding must be present in the Cloudflare Pages project for the API routes to return article data. The migrations create and seed the `articles` table, add the full `content` field, and populate article bodies.

## Project checks

```sh
npm test
npm run lint
npm run build
```

## License

Copyright © 2026 Greywood Gardens. All rights reserved.
