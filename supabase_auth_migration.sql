-- Dota 2 Tracker - Authentication Migration
-- Run this in Supabase SQL Editor to add user authentication support
-- IMPORTANT: Run this AFTER creating the base tables from supabase_schema.sql

-- ============================================
-- Step 1: Add user_id column to all tables
-- ============================================

-- Add user_id to matches table
ALTER TABLE matches ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Add user_id to settings table
ALTER TABLE settings ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Add user_id to sessions table
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Create indexes for user_id columns
CREATE INDEX IF NOT EXISTS idx_matches_user_id ON matches(user_id);
CREATE INDEX IF NOT EXISTS idx_settings_user_id ON settings(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

-- ============================================
-- Step 2: Update Row Level Security Policies
-- ============================================

-- Drop old anonymous policies
DROP POLICY IF EXISTS "Allow anonymous access to matches" ON matches;
DROP POLICY IF EXISTS "Allow anonymous access to settings" ON settings;

-- Matches: Users can only see/modify their own matches
CREATE POLICY "Users can view own matches" ON matches
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own matches" ON matches
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own matches" ON matches
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own matches" ON matches
  FOR DELETE USING (auth.uid() = user_id);

-- Settings: Users can only see/modify their own settings
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own settings" ON settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings" ON settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own settings" ON settings
  FOR UPDATE USING (auth.uid() = user_id);

-- Sessions: Users can only see/modify their own sessions
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sessions" ON sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sessions" ON sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sessions" ON sessions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own sessions" ON sessions
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- Step 3: Create function to auto-set user_id on insert
-- ============================================

-- Function to automatically set user_id
CREATE OR REPLACE FUNCTION set_user_id()
RETURNS TRIGGER AS $$
BEGIN
  NEW.user_id = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Triggers to auto-set user_id
DROP TRIGGER IF EXISTS set_matches_user_id ON matches;
CREATE TRIGGER set_matches_user_id
  BEFORE INSERT ON matches
  FOR EACH ROW
  EXECUTE FUNCTION set_user_id();

DROP TRIGGER IF EXISTS set_settings_user_id ON settings;
CREATE TRIGGER set_settings_user_id
  BEFORE INSERT ON settings
  FOR EACH ROW
  EXECUTE FUNCTION set_user_id();

DROP TRIGGER IF EXISTS set_sessions_user_id ON sessions;
CREATE TRIGGER set_sessions_user_id
  BEFORE INSERT ON sessions
  FOR EACH ROW
  EXECUTE FUNCTION set_user_id();

-- ============================================
-- Step 4: Update settings upsert constraint
-- ============================================

-- Add unique constraint on user_id for settings (one settings row per user)
ALTER TABLE settings DROP CONSTRAINT IF EXISTS settings_user_unique;
ALTER TABLE settings ADD CONSTRAINT settings_user_unique UNIQUE (user_id);

-- ============================================
-- Notes:
-- ============================================
-- After running this migration:
-- 1. Existing data without user_id will NOT be accessible to any user
-- 2. New signups will start fresh with no data
-- 3. If you want to migrate existing data to a user:
--    UPDATE matches SET user_id = 'your-user-uuid-here' WHERE user_id IS NULL;
--    UPDATE settings SET user_id = 'your-user-uuid-here' WHERE user_id IS NULL;
--    UPDATE sessions SET user_id = 'your-user-uuid-here' WHERE user_id IS NULL;
