# Dota 2 Match Tracker

A personal Dota 2 match analytics app to track your ranked games, identify patterns, and climb MMR.

**Live App:** [dota2-tracker-ibtehazcs-projects.vercel.app](https://dota2-tracker-ibtehazcs-projects.vercel.app)

## Features

- **Dashboard** — Win/loss pie charts, hero stats, loss breakdowns, death patterns, discipline metrics, and MMR climbing math
- **Session Tracking** — Start/stop sessions like a stopwatch, track play time, get tilt and fatigue warnings
- **Match Import** — Batch import up to 100 recent ranked matches from OpenDota API with one click
- **Add/Edit Matches** — Log individual matches with detailed analysis (tilt level, loss reason, death pattern, CS stats, notes)
- **Match Log** — Browse, filter, edit, and delete all tracked matches
- **Weekly Summary** — See weekly performance trends
- **Tilt Detection** — Configurable alerts when you're on a losing streak or playing too long
- **Authentication** — Email/password auth via Supabase, each player sees only their own data
- **Dota 2 Theme** — Classic red/black Dota aesthetic with custom styling

## Tech Stack

- **Frontend:** React + Vite, Tailwind CSS + DaisyUI, Recharts
- **Backend:** Supabase (PostgreSQL + Auth + Row Level Security)
- **API:** OpenDota API for match data
- **Hosting:** Vercel

## Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier works)

### Setup

1. Clone the repo:
   ```bash
   git clone https://github.com/YOUR_USERNAME/dota2-tracker.git
   cd dota2-tracker
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```

4. Run the database schema in Supabase SQL Editor:
   - First run `supabase_schema.sql` (creates tables)
   - Then run `supabase_auth_migration.sql` (adds auth + RLS)

5. Enable Email auth in Supabase: **Authentication** → **Providers** → **Email**

6. Start the dev server:
   ```bash
   npm run dev
   ```

### Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for full deployment instructions on Vercel.

## Project Structure

```
src/
├── components/
│   ├── AddMatch/        # QuickAddForm, BatchImport, EditMatch
│   ├── Auth/            # Login, Register, ForgotPassword, ProtectedRoute
│   ├── Dashboard/       # Stats, charts, session controls, tilt alerts
│   ├── MatchLog/        # Match table with edit/delete
│   ├── Navbar.jsx
│   ├── Settings.jsx
│   └── WeeklySummary.jsx
├── contexts/
│   └── AuthContext.jsx   # Supabase auth state management
├── hooks/
│   ├── useMatches.js     # Match CRUD operations
│   └── useSession.js     # Session tracking
├── lib/
│   ├── calculations.js   # Stats calculations
│   ├── opendota.js       # OpenDota API integration
│   ├── supabase.js       # Database operations + localStorage fallback
│   └── tiltDetection.js  # Tilt detection logic
└── index.css             # Dota 2 red/black theme
```

## License

MIT
