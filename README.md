# HabitAutopsy
Track, autopsy, adapt.

## Run locally
1. In `server`: copy `.env.example` to `.env`, fill it, then `npm install && npm start`.
2. In `client`: copy `.env.example` to `.env`, then `npm install && npm run dev`.

## Deploy
- GitHub: `git init && git add . && git commit -m "HabitAutopsy"`, then push to a new repository.
- Atlas: create a free cluster and database user, allow network access for Render, copy the connection string.
- Render: root `server`, build `npm install`, start `npm start`, add the variables in `.env.example`.
- Netlify: base `client`, build `npm run build`, publish `dist`, set `VITE_API_URL=https://YOUR-API.onrender.com/api`.
- Set `CLIENT_URL` on Render to the Netlify URL, without a trailing slash.

## API
POST /api/auth/register, /api/auth/login
POST /api/habits; PUT, DELETE /api/habits/:id
POST /api/checkins
POST /api/suggestions/:id/accept, /ignore
GET /api/analytics/dashboard
