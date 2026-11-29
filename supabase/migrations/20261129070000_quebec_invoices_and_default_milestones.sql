-- Facturation conforme au Québec et parcours complet après la signature.
--  * Numéros de TPS et de TVQ sur le profil de l'entrepreneur.
--  * Factures : TPS (5 %) et TVQ (9,975 %) sur des lignes séparées, avec les
--    numéros d'inscription ; aucune taxe si l'entrepreneur n'est pas inscrit.
--  * À la signature par les deux parties, les jalons de paiement sont créés
--    automatiquement (acompte, puis solde) si le contrat n'en a pas. Sans cela,
--    aucune facture ne pouvait être produite.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS gst_number text,
  ADD COLUMN IF NOT EXISTS qst_number text;

ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS gst numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS qst numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS gst_number text,
  ADD COLUMN IF NOT EXISTS qst_number text,
  ADD COLUMN IF NOT EXISTS contractor_name text;

CREATE OR REPLACE FUNCTION public.on_milestone_approved()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_contract RECORD;
  v_client_name TEXT;
  v_pro_name TEXT;
  v_project_title TEXT;
  v_invoice_number TEXT;
  v_invoice_id UUID;
  v_payment_id UUID;
  v_gst_number TEXT;
  v_qst_number TEXT;
  v_gst NUMERIC := 0;
  v_qst NUMERIC := 0;
  v_amount_ht NUMERIC;
  v_tax_amount NUMERIC;
  v_amount_ttc NUMERIC;
BEGIN
  -- Skip if no real transition or status is not 'approved'
  IF NEW.status <> 'approved' OR OLD.status = 'approved' THEN
    RETURN NEW;
  END IF;

  -- Skip if a payment already exists for this milestone (idempotency)
  IF EXISTS (SELECT 1 FROM contractor_payments WHERE milestone_id = NEW.id) THEN
    RETURN NEW;
  END IF;

  -- Load the parent contract
  SELECT c.id, c.client_id, c.professional_id, c.project_id, c.currency, c.title
  INTO v_contract
  FROM contracts c
  WHERE c.id = NEW.contract_id;

  IF v_contract.id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Resolve display names
  SELECT COALESCE(company_name, full_name, 'Client') INTO v_client_name
  FROM profiles WHERE id = v_contract.client_id;

  SELECT COALESCE(company_name, full_name, 'Entrepreneur') INTO v_pro_name
  FROM profiles WHERE id = v_contract.professional_id;

  SELECT title INTO v_project_title
  FROM projects WHERE id = v_contract.project_id;

  -- Taxes : TPS 5 % et TVQ 9,975 % calculées séparément, seulement si
  -- l'entrepreneur est inscrit (numéro fourni). Un petit fournisseur non
  -- inscrit ne facture pas de taxes.
  SELECT NULLIF(btrim(gst_number), ''), NULLIF(btrim(qst_number), '')
  INTO v_gst_number, v_qst_number
  FROM profiles WHERE id = v_contract.professional_id;

  v_amount_ht := NEW.amount;
  IF v_gst_number IS NOT NULL THEN
    v_gst := ROUND(v_amount_ht * 0.05, 2);
  END IF;
  IF v_qst_number IS NOT NULL THEN
    v_qst := ROUND(v_amount_ht * 0.09975, 2);
  END IF;
  v_tax_amount := v_gst + v_qst;
  v_amount_ttc := v_amount_ht + v_tax_amount;

  -- Generate invoice number
  v_invoice_number := generate_invoice_number();

  -- Insert invoice
  INSERT INTO invoices (
    contractor_id, contract_id, milestone_id, client_id,
    invoice_number, client_name, client_address,
    project_title, milestone,
    amount, gst, qst, gst_number, qst_number, contractor_name, tax, total, currency,
    status, payment_method,
    issued_at, due_at, metadata
  ) VALUES (
    v_contract.professional_id, v_contract.id, NEW.id, v_contract.client_id,
    v_invoice_number, COALESCE(v_client_name, 'Client'), NULL,
    COALESCE(v_project_title, v_contract.title), NEW.title,
    v_amount_ht, v_gst, v_qst, v_gst_number, v_qst_number, v_pro_name, v_tax_amount, v_amount_ttc, COALESCE(v_contract.currency, 'CAD'),
    'pending', 'transfer',
    NOW(), NOW() + INTERVAL '30 days',
    jsonb_build_object('auto_generated', true, 'source', 'milestone_approved')
  ) RETURNING id INTO v_invoice_id;

  -- Insert payment (status pending = awaiting Stripe or manual transfer)
  INSERT INTO contractor_payments (
    contractor_id, contract_id, milestone_id, client_id,
    project_id, project_title, client_name, milestone,
    amount, fee, net_amount, currency,
    status, payment_method, metadata
  ) VALUES (
    v_contract.professional_id, v_contract.id, NEW.id, v_contract.client_id,
    v_contract.project_id, COALESCE(v_project_title, v_contract.title),
    COALESCE(v_client_name, 'Client'), NEW.title,
    v_amount_ttc, 0, v_amount_ttc, COALESCE(v_contract.currency, 'CAD'),
    'pending', 'transfer',
    jsonb_build_object('auto_generated', true, 'invoice_id', v_invoice_id, 'invoice_number', v_invoice_number)
  ) RETURNING id INTO v_payment_id;

  -- Notify the entrepreneur (payment incoming)
  INSERT INTO notifications (
    user_id, type, title, message,
    related_user_id, related_project_id, action_url, metadata
  ) VALUES (
    v_contract.professional_id,
    'payment_pending',
    'Paiement à venir',
    'Le jalon "' || NEW.title || '" a été approuvé. Facture ' || v_invoice_number || ' émise.',
    v_contract.client_id,
    v_contract.project_id,
    '/pro/payments',
    jsonb_build_object(
      'milestone_id', NEW.id,
      'contract_id', v_contract.id,
      'invoice_id', v_invoice_id,
      'payment_id', v_payment_id,
      'amount', v_amount_ttc,
      'invoice_number', v_invoice_number
    )
  );

  -- Notify the client (invoice issued)
  INSERT INTO notifications (
    user_id, type, title, message,
    related_user_id, related_project_id, action_url, metadata
  ) VALUES (
    v_contract.client_id,
    'invoice_issued',
    'Facture émise',
    'Facture ' || v_invoice_number || ' émise par ' || COALESCE(v_pro_name, 'l''entrepreneur') || ' pour le jalon "' || NEW.title || '".',
    v_contract.professional_id,
    v_contract.project_id,
    '/contracts',
    jsonb_build_object(
      'milestone_id', NEW.id,
      'contract_id', v_contract.id,
      'invoice_id', v_invoice_id,
      'amount', v_amount_ttc,
      'invoice_number', v_invoice_number
    )
  );

  RETURN NEW;
END;
$function$;


CREATE OR REPLACE FUNCTION public.create_default_milestones_on_full_signature()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  deposit numeric;
BEGIN
  IF NEW.client_signed_at IS NULL OR NEW.professional_signed_at IS NULL
     OR (OLD.client_signed_at IS NOT NULL AND OLD.professional_signed_at IS NOT NULL) THEN
    RETURN NEW;
  END IF;
  IF EXISTS (SELECT 1 FROM public.contract_milestones WHERE contract_id = NEW.id) THEN
    RETURN NEW;
  END IF;
  IF COALESCE(NEW.total_amount, 0) <= 0 THEN
    RETURN NEW;
  END IF;

  deposit := ROUND(NEW.total_amount * COALESCE(NEW.deposit_percentage, 0) / 100, 2);

  IF deposit > 0 AND deposit < NEW.total_amount THEN
    INSERT INTO public.contract_milestones (contract_id, title, amount, due_date)
    VALUES
      (NEW.id, 'Acompte à la signature', deposit, CURRENT_DATE),
      (NEW.id, 'Solde à la fin des travaux', NEW.total_amount - deposit, NEW.end_date);
  ELSE
    INSERT INTO public.contract_milestones (contract_id, title, amount, due_date)
    VALUES (NEW.id, 'Paiement à la fin des travaux', NEW.total_amount, NEW.end_date);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_default_milestones_on_signature ON public.contracts;
CREATE TRIGGER trg_default_milestones_on_signature
  AFTER UPDATE OF client_signed_at, professional_signed_at ON public.contracts
  FOR EACH ROW
  EXECUTE FUNCTION public.create_default_milestones_on_full_signature();
