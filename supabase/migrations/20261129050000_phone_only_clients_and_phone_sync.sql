-- Permet aux propriétaires de déposer une demande avec leur seul numéro de
-- téléphone (connexion par texto, sans courriel ni mot de passe), et garde le
-- téléphone du profil à jour. Corrige aussi le téléphone saisi à l'inscription
-- par courriel, qui n'était jamais enregistré dans le profil.

ALTER TABLE public.profiles ALTER COLUMN email DROP NOT NULL;

CREATE OR REPLACE FUNCTION public.sync_profile_phone_from_auth()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  verified_phone text := CASE
    WHEN NEW.phone IS NOT NULL AND NEW.phone <> '' AND NEW.phone_confirmed_at IS NOT NULL
      THEN NEW.phone
    ELSE NULL
  END;
  declared_phone text := NULLIF(btrim(NEW.raw_user_meta_data->>'phone'), '');
BEGIN
  UPDATE public.profiles AS profile
  SET phone = COALESCE(verified_phone, profile.phone, LEFT(declared_phone, 32)),
      updated_at = statement_timestamp()
  WHERE profile.id = NEW.id
    AND profile.phone IS DISTINCT FROM COALESCE(verified_phone, profile.phone, LEFT(declared_phone, 32));
  RETURN NEW;
END;
$$;

-- Le nom du trigger commence par « z » pour s'exécuter après la création du profil.
DROP TRIGGER IF EXISTS z_sync_profile_phone_on_insert ON auth.users;
CREATE TRIGGER z_sync_profile_phone_on_insert
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_profile_phone_from_auth();

DROP TRIGGER IF EXISTS z_sync_profile_phone_on_update ON auth.users;
CREATE TRIGGER z_sync_profile_phone_on_update
  AFTER UPDATE OF phone, phone_confirmed_at ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_profile_phone_from_auth();

-- Rattrapage des comptes existants.
UPDATE public.profiles AS profile
SET phone = COALESCE(
      CASE WHEN account.phone_confirmed_at IS NOT NULL THEN NULLIF(account.phone, '') END,
      LEFT(NULLIF(btrim(account.raw_user_meta_data->>'phone'), ''), 32)
    )
FROM auth.users AS account
WHERE account.id = profile.id
  AND profile.phone IS NULL
  AND COALESCE(NULLIF(account.phone, ''), account.raw_user_meta_data->>'phone') IS NOT NULL;
