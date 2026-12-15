-- ============================================================================
-- CareerGo Row Level Security (RLS) Policies (002_careergo_rls.sql)
-- Strict auth.uid() ownership on all user data, authenticated read-only access
-- on published catalogs, and default-deny on internal/legacy tables.
-- No application-role overrides (all authenticated users have identical access).
-- ============================================================================

-- Minimal SECURITY DEFINER helpers used solely to prevent client-side mutation
-- of legacy immutable columns on public.profiles without recursive RLS lookups.
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_college_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT college_id FROM public.profiles WHERE id = auth.uid();
$$;

-- Neutralize legacy role-check functions immediately so no remaining policy can
-- grant cross-user or administrative access.
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT FALSE;
$$;

CREATE OR REPLACE FUNCTION public.is_placement_officer_for(target_college_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT FALSE;
$$;

-- Enable RLS on EVERY application table
ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.firebase_user_migrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_descriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.placement_drives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- profiles: strict auth.uid() owner-only access
-- (legacy role and college_id columns remain immutable to authenticated clients)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS profiles_select_own_or_admin ON public.profiles;
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS profiles_insert_own_safe ON public.profiles;
CREATE POLICY profiles_insert_own_safe ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    id = auth.uid()
    AND role = 'student'
    AND college_id IS NULL
  );

DROP POLICY IF EXISTS profiles_update_own_safe ON public.profiles;
CREATE POLICY profiles_update_own_safe ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = public.current_user_role()
    AND college_id IS NOT DISTINCT FROM public.current_user_college_id()
  );

DROP POLICY IF EXISTS profiles_admin_all ON public.profiles;

-- ----------------------------------------------------------------------------
-- student_profiles: strict auth.uid() owner-only access
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS student_profiles_select ON public.student_profiles;
CREATE POLICY student_profiles_select ON public.student_profiles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS student_profiles_insert_own ON public.student_profiles;
CREATE POLICY student_profiles_insert_own ON public.student_profiles
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS student_profiles_update_own ON public.student_profiles;
CREATE POLICY student_profiles_update_own ON public.student_profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS student_profiles_delete_own ON public.student_profiles;
CREATE POLICY student_profiles_delete_own ON public.student_profiles
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- Catalog tables: authenticated read-only for published rows (service_role writes)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS courses_read_published ON public.courses;
CREATE POLICY courses_read_published ON public.courses
  FOR SELECT TO authenticated
  USING (is_published = TRUE);

DROP POLICY IF EXISTS courses_admin_write ON public.courses;

DROP POLICY IF EXISTS career_roles_read_published ON public.career_roles;
CREATE POLICY career_roles_read_published ON public.career_roles
  FOR SELECT TO authenticated
  USING (is_published = TRUE);

DROP POLICY IF EXISTS career_roles_admin_write ON public.career_roles;

DROP POLICY IF EXISTS skill_catalog_read_published ON public.skill_catalog;
CREATE POLICY skill_catalog_read_published ON public.skill_catalog
  FOR SELECT TO authenticated
  USING (is_published = TRUE);

DROP POLICY IF EXISTS skill_catalog_admin_write ON public.skill_catalog;

DROP POLICY IF EXISTS resources_select ON public.resources;
CREATE POLICY resources_select ON public.resources
  FOR SELECT TO authenticated
  USING (is_published = TRUE OR owner_id = auth.uid());

DROP POLICY IF EXISTS resources_manage ON public.resources;

-- ----------------------------------------------------------------------------
-- Strictly Private User-Owned Tables (auth.uid() ownership only)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS applications_select ON public.applications;
DROP POLICY IF EXISTS applications_insert_own ON public.applications;
DROP POLICY IF EXISTS applications_update_authorized ON public.applications;
DROP POLICY IF EXISTS applications_delete_own ON public.applications;

DROP POLICY IF EXISTS training_enrollments_select ON public.training_enrollments;
DROP POLICY IF EXISTS training_enrollments_manage_own ON public.training_enrollments;
DROP POLICY IF EXISTS training_enrollments_update_authorized ON public.training_enrollments;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'assessments', 'recommendations', 'roadmaps', 'saved_courses',
    'course_enrollments', 'progress_events', 'resumes',
    'job_descriptions', 'interviews', 'notifications',
    'applications', 'training_enrollments'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I_owner_select ON public.%I;', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I_owner_insert ON public.%I;', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I_owner_update ON public.%I;', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I_owner_delete ON public.%I;', tbl, tbl);

    EXECUTE format(
      'CREATE POLICY %I_owner_select ON public.%I FOR SELECT TO authenticated USING (user_id = auth.uid());',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY %I_owner_insert ON public.%I FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY %I_owner_update ON public.%I FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY %I_owner_delete ON public.%I FOR DELETE TO authenticated USING (user_id = auth.uid());',
      tbl, tbl
    );
  END LOOP;

  -- Conditionally ensure public.user_skills has strict auth.uid() owner-only RLS
  IF to_regclass('public.user_skills') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;';
    EXECUTE 'DROP POLICY IF EXISTS user_skills_owner_select ON public.user_skills;';
    EXECUTE 'DROP POLICY IF EXISTS user_skills_owner_insert ON public.user_skills;';
    EXECUTE 'DROP POLICY IF EXISTS user_skills_owner_update ON public.user_skills;';
    EXECUTE 'DROP POLICY IF EXISTS user_skills_owner_delete ON public.user_skills;';

    EXECUTE 'CREATE POLICY user_skills_owner_select ON public.user_skills FOR SELECT TO authenticated USING (user_id = auth.uid());';
    EXECUTE 'CREATE POLICY user_skills_owner_insert ON public.user_skills FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());';
    EXECUTE 'CREATE POLICY user_skills_owner_update ON public.user_skills FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());';
    EXECUTE 'CREATE POLICY user_skills_owner_delete ON public.user_skills FOR DELETE TO authenticated USING (user_id = auth.uid());';
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- Legacy / Internal Tables: drop role-based policies (default-deny for clients;
-- accessible only via server-side service_role credentials; tables preserved)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS colleges_select ON public.colleges;
DROP POLICY IF EXISTS colleges_admin_write ON public.colleges;

DROP POLICY IF EXISTS departments_select ON public.departments;
DROP POLICY IF EXISTS departments_manage ON public.departments;

DROP POLICY IF EXISTS placement_drives_select ON public.placement_drives;
DROP POLICY IF EXISTS placement_drives_manage ON public.placement_drives;

DROP POLICY IF EXISTS training_programs_select ON public.training_programs;
DROP POLICY IF EXISTS training_programs_manage ON public.training_programs;

DROP POLICY IF EXISTS migrations_admin_only ON public.firebase_user_migrations;
DROP POLICY IF EXISTS ai_usage_admin_only ON public.ai_usage;
DROP POLICY IF EXISTS system_settings_admin_only ON public.system_settings;
DROP POLICY IF EXISTS audit_logs_admin_only ON public.audit_logs;

-- Remove legacy role-check functions cleanly when no storage/external policy depends on them
DO $$
BEGIN
  BEGIN
    DROP FUNCTION IF EXISTS public.is_placement_officer_for(UUID);
  EXCEPTION WHEN dependent_objects_still_exist THEN
    NULL;
  END;

  BEGIN
    DROP FUNCTION IF EXISTS public.is_super_admin();
  EXCEPTION WHEN dependent_objects_still_exist THEN
    NULL;
  END;
END;
$$;
