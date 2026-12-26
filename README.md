# Calora

Local-first calorie tracker. Production: https://forgefuel-gray.vercel.app

APPEN : https://forgefuel-gray.vercel.app/onboarding
Webbsida : https://khalilshakra.github.io/Calora/

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000. Onboarding works without an account.

## Optional cloud and photo AI

Copy `.env.example` to `.env.local` and add keys:

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for accounts and sync. Run `supabase/migrations/001_init.sql`, then `supabase/migrations/002_log_source_search.sql`.
- `OPENAI_API_KEY` or `GEMINI_API_KEY` for live meal-photo analysis. Without a key, photo scan returns a demo estimate.

Barcode lookup and food search use Open Food Facts and do not need a key.

## Scripts

- `npm run dev` — local app
- `npm run build` — production build
- `npm test` — serving-size and recipe-line checks
- `npm run lint` — lint
