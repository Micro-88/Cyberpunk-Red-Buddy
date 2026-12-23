-- Ensure service_role can inspect campaign_members & campaigns when running Edge Functions / workers
GRANT SELECT ON TABLE public.campaign_members TO service_role;
GRANT SELECT ON TABLE public.campaigns TO service_role;
