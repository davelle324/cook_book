# Davelle's Cookbook

A personal recipe manager. Import recipes from Instagram or YouTube, add your own with photos, organise into cookbooks, and browse with filtering, search, and dark mode.

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React + Vite |
| Backend | FastAPI (Python) |
| Database | Neon (PostgreSQL) |
| Media storage | Cloudflare R2 |
| Deployment | Vercel |

## Local Setup

```bash
make install   # installs backend (uv) + frontend (npm) deps, creates .env files
make run       # starts backend on :8000 and frontend on :5173
make test      # runs the backend test suite
```

Open **http://localhost:5173**

### Environment variables

Copy `backend/.env.example` to `backend/.env` and fill in:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `R2_ACCOUNT_ID` | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` | R2 API token key ID |
| `R2_SECRET_ACCESS_KEY` | R2 API token secret |
| `R2_BUCKET_NAME` | R2 bucket name |
| `R2_PUBLIC_URL` | Public URL for the R2 bucket |
| `ADMIN_PASSWORD` | Password for the admin account |
| `SECRET_KEY` | Secret used to sign JWT tokens (use a long random string) |

## Features

**Recipes**
- Import from Instagram Reels or YouTube — title and thumbnail fetched automatically via yt-dlp
- Add manually with title, description, ingredients, steps, photos/videos
- Assign tags, cuisine, inspired-by sources, cook time, and cookbooks
- Choose which photo is the primary thumbnail
- Full-text search across title, description, and ingredients
- Filter by tag, cuisine, inspired by, source type, cookbook, or favorites
- Sort A–Z, Z–A, newest, oldest, or quickest
- One-click ❤️ to favorite a recipe (syncs with the Favorites cookbook)

**Cookbooks**
- Visual bookshelf — each cookbook displayed as a coloured book card
- Recipes can belong to multiple cookbooks
- Dedicated cookbook page with its own sort and pagination

**Community suggestions**
- Public suggest-a-recipe form (no login required)
- Suggested recipes sit in a pending queue until approved by admin

**Admin**
- Bulk edit — assign cookbooks, cuisine, tags, inspired by, and time across multiple recipes at once
- Value Manager — rename or merge tags, cuisines, and inspired-by values across all recipes
- Orphaned Media — scan R2 for files not linked to any recipe
- Export — download all recipes as JSON
- Stats — recipe counts, source breakdown, top cuisines (chart), top inspired-by (chart), top tags

**UX**
- Dark mode (persisted in localStorage)
- Grid and list view toggle
- Pagination (24 per page)
- Mobile responsive

## Deployment

The app is deployed on Vercel using the services format defined in `vercel.json`. The frontend and backend are deployed as separate services; all `/api/*` requests are rewritten to the backend service.

Set the same environment variables from `backend/.env` as Vercel environment variables in your project settings.

## Tests

```bash
make test
```

Backend tests use SQLite in-memory and cover auth, recipe CRUD, cookbook CRUD, filtering, approval flow, stats, and the value manager. Tests run automatically on every push via GitHub Actions (`.github/workflows/test.yml`).

## API

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | — | Get a JWT token |
| GET | `/api/recipes` | — | List approved recipes (filterable) |
| GET | `/api/recipes/{id}` | — | Get single recipe |
| POST | `/api/recipes/manual` | ✓ | Create recipe (multipart form) |
| POST | `/api/recipes/import` | ✓ | Import from Instagram/YouTube URL |
| PUT | `/api/recipes/{id}` | ✓ | Update recipe |
| DELETE | `/api/recipes/{id}` | ✓ | Delete recipe |
| POST | `/api/recipes/bulk-update` | ✓ | Bulk update multiple recipes |
| GET | `/api/recipes/pending` | ✓ | List pending recipes |
| POST | `/api/recipes/{id}/approve` | ✓ | Approve a pending recipe |
| POST | `/api/recipes/{id}/favorite` | ✓ | Toggle favorite (syncs Favorites cookbook) |
| POST | `/api/recipes/suggest` | — | Submit a recipe suggestion |
| GET | `/api/cookbooks` | — | List cookbooks |
| GET | `/api/cookbooks/{id}` | — | Get single cookbook |
| POST | `/api/cookbooks` | ✓ | Create cookbook |
| PUT | `/api/cookbooks/{id}` | ✓ | Update cookbook |
| DELETE | `/api/cookbooks/{id}` | ✓ | Delete cookbook |
| GET | `/api/tags` | — | List all tags |
| GET | `/api/cuisines` | — | List all cuisines |
| GET | `/api/inspired-from` | — | List all inspired-by values |
| GET | `/api/stats` | — | Recipe stats and breakdowns |
| GET | `/api/export` | — | Export all recipes as JSON |
| GET | `/api/settings/{key}` | — | Get a site setting |
| PUT | `/api/settings/{key}` | ✓ | Update a site setting |
| POST | `/api/media/{id}/set-primary` | ✓ | Set primary media for a recipe |
| DELETE | `/api/media/{id}` | ✓ | Delete a media file |
| GET | `/api/admin/values` | ✓ | List all tag/cuisine/inspired values |
| POST | `/api/admin/rename-value` | ✓ | Rename a value across all recipes |
| GET | `/api/admin/orphaned-media` | ✓ | List orphaned R2 files |
| DELETE | `/api/admin/orphaned-media` | ✓ | Delete orphaned R2 files |
