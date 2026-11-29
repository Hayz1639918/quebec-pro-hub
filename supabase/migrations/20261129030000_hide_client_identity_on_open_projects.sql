-- Loi 25 : tant qu'un projet est ouvert, ni les visiteurs ni les entrepreneurs
-- ne doivent voir l'identité du propriétaire. La vue publique ne garde que la
-- ville et la région ; le nom n'est lu dans `profiles` (avec ses règles RLS)
-- qu'une fois la mise en relation faite, ou par le propriétaire lui-même.
CREATE OR REPLACE VIEW public.public_project_clients
WITH (security_barrier = true)
AS
SELECT DISTINCT
  project.id AS project_id,
  profile.id,
  NULL::text AS full_name,
  NULL::text AS company_name,
  profile.city,
  profile.region,
  NULL::text AS profile_picture_url
FROM public.projects AS project
JOIN public.profiles AS profile ON profile.id = project.client_id
WHERE project.status = 'open';

REVOKE ALL ON public.public_project_clients FROM PUBLIC;
GRANT SELECT ON public.public_project_clients TO anon, authenticated;
