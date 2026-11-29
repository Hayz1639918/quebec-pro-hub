-- Profils : qui peut lire le profil complet de qui.
--  * Corrige une fuite : tout utilisateur connecté pouvait lire le profil
--    complet (courriel, téléphone, adresse) de n'importe quel client ayant un
--    projet ouvert. Avec la mise en relation, seuls les 3 entrepreneurs invités
--    y ont accès (clause « invitation » ci-dessous).
--  * Ajoute le sens inverse manquant : un client peut lire le profil d'un
--    entrepreneur qui a soumissionné sur l'un de ses projets (le nom de
--    l'entrepreneur s'affichait « Entrepreneur » dans la soumission).
CREATE OR REPLACE FUNCTION public.has_business_relationship(target_profile uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    -- Conversation entre les deux usagers
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE (c.participant_1_id = auth.uid() AND c.participant_2_id = target_profile)
         OR (c.participant_2_id = auth.uid() AND c.participant_1_id = target_profile)
    )
    -- Contrat entre les deux usagers
    OR EXISTS (
      SELECT 1 FROM contracts k
      WHERE (k.client_id = target_profile AND k.professional_id = auth.uid())
         OR (k.professional_id = target_profile AND k.client_id = auth.uid())
    )
    -- Proposition de contrat entre les deux usagers
    OR EXISTS (
      SELECT 1 FROM contract_proposals cp
      WHERE (cp.client_id = target_profile AND cp.professional_id = auth.uid())
         OR (cp.professional_id = target_profile AND cp.client_id = auth.uid())
    )
    -- Invitation à un projet entre les deux usagers
    OR EXISTS (
      SELECT 1 FROM project_invitations pi
      WHERE (pi.client_id = target_profile AND pi.professional_id = auth.uid())
         OR (pi.professional_id = target_profile AND pi.client_id = auth.uid())
    )
    -- Paiement entre les deux usagers
    OR EXISTS (
      SELECT 1 FROM contractor_payments p
      WHERE (p.client_id = target_profile AND p.contractor_id = auth.uid())
         OR (p.contractor_id = target_profile AND p.client_id = auth.uid())
    )
    -- Le pro courant a soumissionné sur un projet du client cible
    OR EXISTS (
      SELECT 1 FROM proposals pr
      JOIN projects pj ON pj.id = pr.project_id
      WHERE pr.professional_id = auth.uid() AND pj.client_id = target_profile
    )
    -- Le pro cible a soumissionné sur un projet du client courant
    OR EXISTS (
      SELECT 1 FROM proposals pr
      JOIN projects pj ON pj.id = pr.project_id
      WHERE pr.professional_id = target_profile AND pj.client_id = auth.uid()
    )
    -- Le client cible a laissé un avis au pro courant (nom du signataire)
    OR EXISTS (
      SELECT 1 FROM reviews r
      WHERE r.client_id = target_profile AND r.professional_id = auth.uid()
    )
$function$;

