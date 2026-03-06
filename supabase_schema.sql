-- Dota 2 Tracker Database Schema
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/brmtmfhwvnbrzfmwabmc/sql

-- Settings table
CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  steam_account_id BIGINT,
  starting_mmr INT DEFAULT 3000,
  target_mmr INT DEFAULT 4000,
  games_per_week_target INT DEFAULT 6,
  session_gap_hours INT DEFAULT 2,
  loss_threshold INT DEFAULT 2,
  session_fatigue_limit INT DEFAULT 4,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Matches table (all 24 fields)
CREATE TABLE IF NOT EXISTS matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id BIGINT,

  -- Core data
  hero_name TEXT NOT NULL,
  hero_id INT,
  result TEXT CHECK (result IN ('W', 'L')),
  date DATE DEFAULT CURRENT_DATE,
  day_of_week TEXT,

  -- MMR
  mmr_change INT DEFAULT 0,

  -- Performance
  kills INT DEFAULT 0,
  deaths INT DEFAULT 0,
  assists INT DEFAULT 0,
  gpm INT,
  xpm INT,
  duration_minutes INT,
  last_hits INT,

  -- Laning
  cs_10min INT,
  cs_15min INT,
  key_item_timing INT,

  -- Discipline
  warmed_up BOOLEAN DEFAULT false,
  session_game_num INT DEFAULT 1,
  tilt_level INT CHECK (tilt_level BETWEEN 1 AND 5),
  played_after_tilt_warning BOOLEAN DEFAULT false,

  -- Analysis
  loss_reason TEXT,
  death_pattern TEXT,

  -- Meta
  role TEXT DEFAULT 'offlane',
  side TEXT,
  party_size INT,
  notes TEXT,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_matches_created_at ON matches(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_matches_match_id ON matches(match_id);
CREATE INDEX IF NOT EXISTS idx_matches_hero_name ON matches(hero_name);
CREATE INDEX IF NOT EXISTS idx_matches_result ON matches(result);

-- Enable Row Level Security (optional, for multi-user later)
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Allow anonymous access for now (single user)
CREATE POLICY "Allow anonymous access to matches" ON matches FOR ALL USING (true);
CREATE POLICY "Allow anonymous access to settings" ON settings FOR ALL USING (true);

-- Insert default settings
INSERT INTO settings (steam_account_id, starting_mmr, target_mmr, games_per_week_target, session_gap_hours, loss_threshold, session_fatigue_limit)
VALUES (847681137, 3000, 4000, 6, 2, 2, 4)
ON CONFLICT DO NOTHING;

-- Migration: Add new columns if they don't exist (run this if you already have the table)
-- ALTER TABLE settings ADD COLUMN IF NOT EXISTS session_gap_hours INT DEFAULT 2;
-- ALTER TABLE settings ADD COLUMN IF NOT EXISTS loss_threshold INT DEFAULT 2;
-- ALTER TABLE settings ADD COLUMN IF NOT EXISTS session_fatigue_limit INT DEFAULT 4;

-- Sessions table for manual session tracking
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  games_played INT DEFAULT 0,
  wins INT DEFAULT 0,
  losses INT DEFAULT 0,
  mmr_change INT DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add session_id to matches table
ALTER TABLE matches ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES sessions(id);

-- Index for active sessions
CREATE INDEX IF NOT EXISTS idx_sessions_is_active ON sessions(is_active);
CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON sessions(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_matches_session_id ON matches(session_id);
