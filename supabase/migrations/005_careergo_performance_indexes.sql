-- ============================================================================
-- CareerGo Query Performance Indexes (005_careergo_performance_indexes.sql)
-- Idempotent, non-destructive indexes aligned with actual CareerGo query patterns.
-- Preserves all existing tables, data, and RLS policies.
-- ============================================================================

-- Composite index matching listRoadmapsByOwner (user_id + status + updated_at DESC)
CREATE INDEX IF NOT EXISTS idx_roadmaps_user_status_updated
  ON public.roadmaps (user_id, status, updated_at DESC);

-- Composite index matching listJobDescriptionsByOwner (user_id + analyzed_at DESC)
CREATE INDEX IF NOT EXISTS idx_job_descriptions_user_analyzed
  ON public.job_descriptions (user_id, analyzed_at DESC);

-- Composite index matching listInterviewsByOwner filtered/sorted queries
CREATE INDEX IF NOT EXISTS idx_interviews_user_status_created
  ON public.interviews (user_id, status, created_at DESC);

-- Conditional index matching listUserSkillsByOwner (user_id + is_primary DESC + updated_at DESC)
DO $$
BEGIN
  IF to_regclass('public.user_skills') IS NOT NULL THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_user_skills_user_primary_updated ON public.user_skills (user_id, is_primary DESC, updated_at DESC);';
  END IF;
END;
$$;
