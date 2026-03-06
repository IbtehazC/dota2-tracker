-- Drop the old global unique constraint on match_id
ALTER TABLE matches DROP CONSTRAINT IF EXISTS matches_match_id_key;

-- Add a per-user unique constraint (same user can't import same match twice, but different users can)
ALTER TABLE matches ADD CONSTRAINT matches_user_match_unique UNIQUE (user_id, match_id);
