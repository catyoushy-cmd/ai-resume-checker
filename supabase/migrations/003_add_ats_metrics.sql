-- ATS optimization score (% of vacancy keywords found in final resume)
ALTER TABLE results ADD COLUMN IF NOT EXISTS ats_score int;

-- AI-check: true = no AI-marker stop words detected in the rewritten resume
ALTER TABLE results ADD COLUMN IF NOT EXISTS ai_check_passed boolean;
