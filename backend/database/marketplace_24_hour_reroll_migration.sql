CREATE OR REPLACE FUNCTION public.reroll_campaign_marketplace_24h(
  p_campaign_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL
     OR p_campaign_id IS NULL
     OR NOT COALESCE(public._is_user_campaign_gm(p_campaign_id, v_user_id), false) THEN
    RAISE EXCEPTION 'Only the selected campaign GM can reroll its 24 Hour Market.'
      USING ERRCODE = '42501';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_campaign_id::text, 24));

  UPDATE public.campaign_marketplace_24h_snapshots
  SET status = 'expired'
  WHERE campaign_id = p_campaign_id
    AND status = 'active';

  RETURN public.get_or_generate_campaign_marketplace_24h(p_campaign_id);
END;
$$;

REVOKE ALL ON FUNCTION public.reroll_campaign_marketplace_24h(uuid)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reroll_campaign_marketplace_24h(uuid)
  TO authenticated;
