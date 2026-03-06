# Dota 2 Tracker - Deployment Guide

## Prerequisites
1. A Supabase account (free tier works)
2. A Vercel account (free tier works)
3. A GitHub account

---

## Step 1: Set Up Supabase Authentication

### 1.1 Enable Email Auth in Supabase
1. Go to your Supabase project dashboard
2. Navigate to **Authentication** → **Providers**
3. Ensure **Email** provider is enabled
4. Optionally disable "Confirm email" for easier testing (Authentication → Settings → Email Auth)

### 1.2 Run Database Migrations
In Supabase SQL Editor, run the following in order:

**First**, run the base schema (if not already done):
```sql
-- Run contents of supabase_schema.sql
```

**Then**, run the auth migration:
```sql
-- Run contents of supabase_auth_migration.sql
```

### 1.3 Configure Site URL
1. Go to **Authentication** → **URL Configuration**
2. Set **Site URL** to your Vercel URL (e.g., `https://your-app.vercel.app`)
3. Add `https://your-app.vercel.app/**` to **Redirect URLs**

---

## Step 2: Deploy to Vercel

### 2.1 Push to GitHub
```bash
cd dota2-tracker
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/dota2-tracker.git
git push -u origin main
```

### 2.2 Import to Vercel
1. Go to [vercel.com](https://vercel.com) and sign in
2. Click **Add New** → **Project**
3. Import your GitHub repository
4. Configure:
   - **Framework Preset**: Vite
   - **Root Directory**: `dota2-tracker` (if not at repo root)

### 2.3 Add Environment Variables
In Vercel project settings → **Environment Variables**, add:

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | Your Supabase project URL (e.g., `https://xxx.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anon/public key |

You can find these in Supabase: **Settings** → **API** → **Project URL** and **anon public** key.

### 2.4 Deploy
Click **Deploy** and wait for the build to complete.

---

## Step 3: Test Your Deployment

1. Visit your Vercel URL
2. Click **Sign Up** to create an account
3. Check your email for confirmation (if enabled)
4. Log in and start tracking matches!

---

## Troubleshooting

### "Supabase not configured" error
- Make sure environment variables are set in Vercel
- Redeploy after adding environment variables

### "Not authenticated" errors
- Check that your Supabase RLS policies are correct
- Run the auth migration SQL if you haven't

### Auth emails not sending
- Check Supabase **Authentication** → **Email Templates**
- Verify your email settings aren't hitting rate limits

### Redirect loop on login
- Ensure your Vercel URL is added to Supabase's Redirect URLs
- Check that the Site URL matches your deployment

---

## Local Development

Create a `.env` file in the `dota2-tracker` folder:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

Then run:
```bash
npm install
npm run dev
```

---

## Migrating Existing Data to a User

If you have existing data from before auth was added:

```sql
-- Find your user ID from auth.users table
SELECT id FROM auth.users WHERE email = 'your@email.com';

-- Update your existing data
UPDATE matches SET user_id = 'your-user-uuid-here' WHERE user_id IS NULL;
UPDATE settings SET user_id = 'your-user-uuid-here' WHERE user_id IS NULL;
UPDATE sessions SET user_id = 'your-user-uuid-here' WHERE user_id IS NULL;
```
