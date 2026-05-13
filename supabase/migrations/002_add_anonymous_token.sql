-- Add anonymous_token for secure per-result anonymous access
ALTER TABLE results ADD COLUMN IF NOT EXISTS anonymous_token text;

CREATE UNIQUE INDEX IF NOT EXISTS results_anonymous_token_idx
  ON results(anonymous_token)
  WHERE anonymous_token IS NOT NULL;

-- Fix RLS: remove open "user_id IS NULL" policy that exposed all anonymous rows to everyone
DROP POLICY IF EXISTS "results_select" ON results;
DROP POLICY IF EXISTS "results_update_own" ON results;

-- Authenticated users see only their own rows via RLS.
-- Anonymous rows are accessed via service role + manual anonymous_token check.
CREATE POLICY "results_select" ON results
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "results_update_own" ON results
  FOR UPDATE USING (user_id = auth.uid());
