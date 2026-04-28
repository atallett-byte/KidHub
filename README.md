# Kids App — Deploy Guide

A React kids' app that gets deployed to Vercel. Free tier covers everything.

## What you're shipping

- **Frontend:** static React build, served from Vercel's CDN
- **Backend:** a single serverless function at `/api/claude` that proxies requests to the Anthropic API. Your API key lives on the server only — never exposed to the browser.
- **Storage:** uses `localStorage` in each kid's browser (each kid will have their own profile/points if they share a device).

## Prerequisites

1. A **GitHub** account (free)
2. A **Vercel** account (free, sign in with GitHub)
3. An **Anthropic API key** (you said you've got this covered)
4. **Node.js** installed locally if you want to test before deploying. Optional — you can deploy straight from GitHub without ever running it locally.

## The 10-minute deploy

### 1. Get the code into GitHub

The simplest path: drag-and-drop on github.com.

1. Go to https://github.com/new
2. Name it whatever you want (e.g. `kids-app`). Keep it **Private**.
3. Create the repo (don't add a README — we already have one).
4. On the empty repo page, click **"uploading an existing file"**.
5. Drag the **entire contents** of this folder (`package.json`, `src/`, `api/`, `index.html`, etc.) into the upload area.
6. Commit.

If you're more comfortable with the terminal:
```bash
cd kids-app-deploy
git init
git add .
git commit -m "initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/kids-app.git
git push -u origin main
```

### 2. Deploy on Vercel

1. Go to https://vercel.com/new
2. **Import** your `kids-app` repo (Vercel will detect it's a Vite project automatically).
3. Before clicking **Deploy**, expand **Environment Variables** and add:
   - **Name:** `ANTHROPIC_API_KEY`
   - **Value:** `sk-ant-...` (your real key)
4. Click **Deploy**.
5. Wait ~60 seconds. Vercel gives you a URL like `kids-app-abc123.vercel.app`.

That URL is your bookmarkable home page. Send it to the family devices.

### 3. (Optional) Custom domain or nicer URL

In the Vercel dashboard → your project → **Settings** → **Domains** you can:
- Add a domain you own (free)
- Change the auto-generated `*.vercel.app` subdomain to something you prefer (free)

Easiest: just rename to e.g. `our-family-app.vercel.app`.

## Test before deploying (optional)

```bash
cd kids-app-deploy
npm install
npm run dev
```

Open the printed URL. The app will load, but the Daily section's AI features will fail in local dev unless you're running the API proxy too. The fallback bank kicks in so you'll still see daily content. To test the API path locally, install Vercel's CLI and run `vercel dev` instead of `npm run dev` — that runs the serverless function locally with your env var.

To set the env var for local testing, create a `.env.local` file:
```
ANTHROPIC_API_KEY=sk-ant-...
```

(`.env.local` is in `.gitignore` so it won't get pushed to GitHub.)

## Updating the app later

After deployment, every push to `main` on GitHub auto-deploys to Vercel. No extra steps. To update:
- edit a file
- commit + push
- Vercel rebuilds in ~30 sec

If you'd rather edit on github.com directly: open any file in the GitHub web UI, click the pencil icon, edit, commit. Same auto-deploy happens.

## Troubleshooting

**"Failed to load Daily content"**
- Check the browser console for the actual error
- If you see HTTP 401 from `/api/claude` → your `ANTHROPIC_API_KEY` env var is wrong or missing on Vercel. Settings → Environment Variables → check it, then redeploy.
- If you see HTTP 429 → rate-limited. The fallback content bank should kick in.

**Daily content seems frozen on yesterday's content**
- Tell whoever's using the app to refresh. The cache is keyed by date and only re-fetches when the date changes.
- Or open browser DevTools → Application → Local Storage → delete the `dailyAnimal`, `dailyScifact`, `dailyJoke`, `dailyPuzzle` keys.

**Animal photos missing**
- Wikipedia doesn't have an article matching that animal's name. The placeholder gallery shows. The AI sometimes generates obscure animal names that don't have Wikipedia articles — that's OK.

**Want to swap Wikipedia for a richer image source**
- Edit `src/App.jsx`, find `fetchAnimalImages`, replace with your preferred provider (Unsplash, Pexels, iNaturalist all work). The function should return `[{ url, alt, credit }, ...]` and the gallery will render automatically.

## Costs

- Vercel free tier: handles plenty of family-sized traffic
- Anthropic API: each kid hitting the Daily tab costs ~4 small Claude calls per day (one per card). With three kids opening the app once a day, you're looking at ~12 calls/day, ~360/month. Cents per month at typical Sonnet pricing.

## File map

```
kids-app-deploy/
├── api/
│   └── claude.js          ← serverless proxy to Anthropic
├── src/
│   ├── App.jsx            ← the entire app
│   ├── main.jsx           ← React entry point
│   └── index.css          ← Tailwind + base styles
├── index.html
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── vite.config.js
├── .gitignore
└── README.md              ← this file
```
