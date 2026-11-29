-- Corrige guard_milestone_approval : COALESCE(OLD.status, '') convertissait ''
-- vers l'enum milestone_status, ce qui faisait échouer TOUTE mise à jour du
-- statut d'un jalon (« invalid input value for enum milestone_status: "" »).
-- Conséquence : l'entrepreneur ne pouvait pas demander la validation d'un
-- jalon, donc aucune facture n'était jamais émise.
CREATE OR REPLACE FUNCTION public.guard_milestone_approval()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_client UUID;
BEGIN
  IF NEW.status = 'approved' AND OLD.status IS DISTINCT FROM 'approved' THEN
    SELECT client_id INTO v_client FROM contracts WHERE id = NEW.contract_id;
    -- v_uid IS NULL = contexte service/définisseur (autorisé) ;
    -- sinon seul le client peut approuver (bloque l'entrepreneur).
    IF v_uid IS NOT NULL AND v_uid <> v_client THEN
      RAISE EXCEPTION 'Seul le client peut approuver un jalon';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
