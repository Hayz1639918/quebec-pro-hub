-- Nouveau modèle BâtirNet
--  1. Chaque demande est envoyée automatiquement à 3 entrepreneurs au maximum
--     (métier, puis région ou ville, puis rotation équitable). Les autres
--     entrepreneurs et les visiteurs ne voient plus les projets.
--  2. Seuls les entrepreneurs mis en relation peuvent soumissionner.
--  3. Publier une demande exige un numéro de téléphone vérifié par texto.
--  4. Une commission de 3 % (300 $ maximum) est enregistrée quand le contrat
--     est signé par les deux parties.

-- ---------------------------------------------------------------------------
-- Téléphone vérifié
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_phone_verified()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users AS account
    WHERE account.id = (SELECT auth.uid())
      AND account.phone IS NOT NULL
      AND account.phone <> ''
      AND account.phone_confirmed_at IS NOT NULL
  );
$$;

REVOKE ALL ON FUNCTION public.current_user_phone_verified() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_phone_verified() TO authenticated;

DROP POLICY IF EXISTS "Clients can create projects" ON public.projects;
CREATE POLICY "Clients can create projects"
  ON public.projects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = client_id
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = (SELECT auth.uid())
        AND profiles.user_type = 'client'::public.user_type
    )
    AND (SELECT public.current_user_phone_verified())
  );

-- ---------------------------------------------------------------------------
-- Visibilité des projets : plus de place de marché publique
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "anon_read_open_projects" ON public.projects;

CREATE OR REPLACE FUNCTION public.can_access_project(target_project uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.projects AS project
    WHERE project.id = target_project
      AND (
        project.client_id = (SELECT auth.uid())
        OR project.assigned_professional_id = (SELECT auth.uid())
        OR EXISTS (
          SELECT 1
          FROM public.profiles AS profile
          WHERE profile.id = (SELECT auth.uid())
            AND profile.is_admin = true
        )
        OR EXISTS (
          SELECT 1
          FROM public.proposals AS proposal
          WHERE proposal.project_id = project.id
            AND proposal.professional_id = (SELECT auth.uid())
        )
        OR EXISTS (
          SELECT 1
          FROM public.project_invitations AS invitation
          WHERE invitation.project_id = project.id
            AND invitation.professional_id = (SELECT auth.uid())
            AND invitation.status <> 'declined'
        )
        OR EXISTS (
          SELECT 1
          FROM public.contracts AS contract
          WHERE contract.project_id = project.id
            AND (
              contract.client_id = (SELECT auth.uid())
              OR contract.professional_id = (SELECT auth.uid())
            )
        )
      )
  );
$$;

-- La vue publique des clients ne sert plus qu'aux personnes qui ont déjà accès.
REVOKE SELECT ON public.public_project_clients FROM anon;

-- ---------------------------------------------------------------------------
-- Soumissions : seulement les entrepreneurs mis en relation
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Professionals can insert proposals" ON public.proposals;
CREATE POLICY "Professionals can insert proposals"
  ON public.proposals
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = professional_id
    AND EXISTS (
      SELECT 1
      FROM public.project_invitations AS invitation
      JOIN public.projects AS project ON project.id = invitation.project_id
      WHERE invitation.project_id = proposals.project_id
        AND invitation.professional_id = (SELECT auth.uid())
        AND invitation.status <> 'declined'
        AND project.status = 'open'
    )
  );

-- ---------------------------------------------------------------------------
-- Mise en relation automatique (3 entrepreneurs au maximum)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.professional_offers_service(services text, wanted text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
BEGIN
  IF services IS NULL OR wanted IS NULL THEN
    RETURN false;
  END IF;
  BEGIN
    RETURN (services::jsonb) ? wanted;
  EXCEPTION WHEN others THEN
    RETURN position(lower(wanted) IN lower(services)) > 0;
  END;
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_project_professionals(p_project_id uuid, p_limit integer DEFAULT 3)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  target public.projects%ROWTYPE;
  already integer;
  inserted integer;
BEGIN
  SELECT * INTO target FROM public.projects WHERE id = p_project_id;
  IF NOT FOUND OR target.status <> 'open' THEN
    RETURN 0;
  END IF;

  SELECT count(*) INTO already
  FROM public.project_invitations
  WHERE project_id = p_project_id AND status <> 'declined';

  IF already >= p_limit THEN
    RETURN 0;
  END IF;

  WITH candidates AS (
    SELECT
      profile.id,
      (CASE WHEN target.region IS NOT NULL AND profile.region = target.region THEN 2 ELSE 0 END)
        + (CASE WHEN target.city IS NOT NULL AND lower(btrim(profile.city)) = lower(btrim(target.city)) THEN 2 ELSE 0 END)
        AS proximity,
      (
        SELECT count(*)
        FROM public.project_invitations AS recent
        WHERE recent.professional_id = profile.id
          AND recent.created_at > now() - interval '30 days'
      ) AS recent_load
    FROM public.profiles AS profile
    WHERE profile.user_type = 'professional'::public.user_type
      AND profile.profile_completed = true
      AND profile.id <> target.client_id
      AND public.professional_offers_service(profile.services_offered, target.category)
      AND NOT EXISTS (
        SELECT 1 FROM public.project_invitations AS existing
        WHERE existing.project_id = p_project_id
          AND existing.professional_id = profile.id
      )
  ),
  picked AS (
    SELECT id
    FROM candidates
    ORDER BY proximity DESC, recent_load ASC, random()
    LIMIT (p_limit - already)
  )
  INSERT INTO public.project_invitations (project_id, client_id, professional_id, message, status)
  SELECT p_project_id, target.client_id, picked.id,
         'Mise en relation automatique BâtirNet', 'pending'
  FROM picked;

  GET DIAGNOSTICS inserted = ROW_COUNT;
  RETURN inserted;
END;
$$;

REVOKE ALL ON FUNCTION public.assign_project_professionals(uuid, integer) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.on_project_created_assign_professionals()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.assign_project_professionals(NEW.id, 3);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assign_professionals_on_project ON public.projects;
CREATE TRIGGER trg_assign_professionals_on_project
  AFTER INSERT ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.on_project_created_assign_professionals();

-- Quand un entrepreneur décline, on propose la demande au suivant.
CREATE OR REPLACE FUNCTION public.on_invitation_declined_reassign()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'declined' AND OLD.status IS DISTINCT FROM 'declined' THEN
    PERFORM public.assign_project_professionals(NEW.project_id, 3);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reassign_on_invitation_declined ON public.project_invitations;
CREATE TRIGGER trg_reassign_on_invitation_declined
  AFTER UPDATE OF status ON public.project_invitations
  FOR EACH ROW
  EXECUTE FUNCTION public.on_invitation_declined_reassign();

-- ---------------------------------------------------------------------------
-- Coordonnées du client : visibles après la mise en relation seulement
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_project_client_contact(p_project_id uuid)
RETURNS TABLE (full_name text, company_name text, email text, phone text, city text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT profile.full_name, profile.company_name, profile.email,
         COALESCE(NULLIF(account.phone, ''), profile.phone) AS phone,
         COALESCE(project.city, profile.city) AS city
  FROM public.projects AS project
  JOIN public.profiles AS profile ON profile.id = project.client_id
  LEFT JOIN auth.users AS account ON account.id = project.client_id
  WHERE project.id = p_project_id
    AND (
      project.client_id = (SELECT auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.project_invitations AS invitation
        WHERE invitation.project_id = project.id
          AND invitation.professional_id = (SELECT auth.uid())
          AND invitation.status <> 'declined'
      )
      OR EXISTS (
        SELECT 1 FROM public.profiles AS admin_profile
        WHERE admin_profile.id = (SELECT auth.uid()) AND admin_profile.is_admin = true
      )
    );
$$;

REVOKE ALL ON FUNCTION public.get_project_client_contact(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_project_client_contact(uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- Commission BâtirNet : 3 % du contrat signé, 300 $ maximum
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL UNIQUE REFERENCES public.contracts(id) ON DELETE RESTRICT,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  professional_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  contract_amount numeric(12,2) NOT NULL CHECK (contract_amount >= 0),
  rate numeric(5,4) NOT NULL DEFAULT 0.03,
  cap numeric(12,2) NOT NULL DEFAULT 300,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  status text NOT NULL DEFAULT 'due' CHECK (status IN ('due', 'invoiced', 'paid', 'waived')),
  signed_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_platform_commissions_professional
  ON public.platform_commissions (professional_id, created_at DESC);

ALTER TABLE public.platform_commissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Professionals read own commissions" ON public.platform_commissions;
CREATE POLICY "Professionals read own commissions"
  ON public.platform_commissions
  FOR SELECT
  TO authenticated
  USING (professional_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins update commissions" ON public.platform_commissions;
CREATE POLICY "Admins update commissions"
  ON public.platform_commissions
  FOR UPDATE
  TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

REVOKE ALL ON public.platform_commissions FROM anon;
GRANT SELECT, UPDATE ON public.platform_commissions TO authenticated;

CREATE OR REPLACE FUNCTION public.record_commission_on_full_signature()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.client_signed_at IS NOT NULL
     AND NEW.professional_signed_at IS NOT NULL
     AND (OLD.client_signed_at IS NULL OR OLD.professional_signed_at IS NULL) THEN
    INSERT INTO public.platform_commissions (
      contract_id, project_id, professional_id, contract_amount, amount, signed_at
    ) VALUES (
      NEW.id, NEW.project_id, NEW.professional_id, NEW.total_amount,
      LEAST(round(NEW.total_amount * 0.03, 2), 300),
      GREATEST(NEW.client_signed_at, NEW.professional_signed_at)
    )
    ON CONFLICT (contract_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_record_commission_on_signature ON public.contracts;
CREATE TRIGGER trg_record_commission_on_signature
  AFTER UPDATE OF client_signed_at, professional_signed_at ON public.contracts
  FOR EACH ROW
  EXECUTE FUNCTION public.record_commission_on_full_signature();
