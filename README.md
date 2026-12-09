# Personal Cookbook

A personal recipe manager. Import recipes from Instagram (video + caption) or add your own with photos.

## Setup

### Backend

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env        # optional: add Instagram credentials for private posts
uvicorn main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**

## Features

- **Import from Instagram** — paste any public post/Reel URL; the video and caption are saved automatically
- **Add manually** — fill in title, ingredients, steps and upload photos/videos
- **Recipe grid** — browse all recipes as cards with thumbnails
- **Recipe detail** — view media, full description, ingredients list, and step-by-step instructions

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/recipes` | List all recipes |
| GET | `/api/recipes/{id}` | Get single recipe |
| POST | `/api/recipes/import` | Import from Instagram URL |
| POST | `/api/recipes/manual` | Create recipe (multipart form) |
| DELETE | `/api/recipes/{id}` | Delete recipe and its files |
| GET | `/api/media/{filename}` | Serve uploaded media |

## Configuration

Create `backend/.env` from `.env.example`:

| Variable | Description |
|----------|-------------|
| `IG_USERNAME` | Instagram username (optional — only needed for private posts) |
| `IG_PASSWORD` | Instagram password (optional) |

## Notes

- Instagram import uses [instaloader](https://instaloader.github.io/) and works on **public** posts without credentials.
- For private posts (your own or accounts you follow), add your Instagram credentials to `backend/.env`.
- The SQLite database is created automatically at `backend/cookbook.db` on first run.
- Uploaded files are stored in `backend/uploads/`.
