import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const githubPat = Deno.env.get('GITHUB_PAT') ?? '';
  const githubRepo = Deno.env.get('GITHUB_REPOSITORY') ?? '';
  const githubRef = Deno.env.get('GITHUB_REF') ?? 'main';

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Supabase Edge Function environment is incomplete.' }, 500);
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return jsonResponse({ error: 'Missing Authorization bearer token.' }, 401);
  }

  let body: { campaignId?: string; mapId?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const campaignId = String(body.campaignId ?? '').trim();
  const mapId = String(body.mapId ?? '').trim();
  if (!campaignId || !mapId) {
    return jsonResponse({ error: 'campaignId and mapId are required.' }, 400);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Authenticate caller via Supabase Auth
  const { data: authData, error: authErr } = await adminClient.auth.getUser(token);
  if (authErr || !authData?.user) {
    return jsonResponse({ error: 'Invalid or expired authentication session.' }, 401);
  }
  const callerId = authData.user.id;

  // 2. Verify caller is GM of target campaign
  // Prefer SECURITY DEFINER RPC `_is_user_campaign_gm` so missing direct SELECT grants on `campaign_members`
  // for `service_role` never cause false 403/42501 rejections.
  let isGm = false;
  const { data: rpcIsGm, error: rpcIsGmErr } = await adminClient.rpc('_is_user_campaign_gm', {
    p_campaign_id: campaignId,
    p_user_id: callerId,
  });

  if (!rpcIsGmErr && typeof rpcIsGm === 'boolean') {
    isGm = rpcIsGm;
  } else {
    const { data: memberRow, error: memberErr } = await adminClient
      .from('campaign_members')
      .select('role')
      .eq('campaign_id', campaignId)
      .eq('user_id', callerId)
      .maybeSingle();

    if (!memberErr && memberRow) {
      isGm = String(memberRow.role ?? '').trim().toLowerCase() === 'gm';
    } else {
      const apiKey = req.headers.get('apikey') ?? serviceRoleKey;
      const userClient = createClient(supabaseUrl, apiKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${token}` } },
      });

      const { data: userMemberRow, error: userMemberErr } = await userClient
        .from('campaign_members')
        .select('role')
        .eq('campaign_id', campaignId)
        .eq('user_id', callerId)
        .maybeSingle();

      if (userMemberErr) {
        return jsonResponse(
          {
            error: `Failed verifying campaign GM role (${userMemberErr.code || 'DB_ERROR'}): ${userMemberErr.message}`,
          },
          500
        );
      }
      isGm = Boolean(userMemberRow && String(userMemberRow.role ?? '').trim().toLowerCase() === 'gm');
    }
  }

  if (!isGm) {
    return jsonResponse({ error: 'Only the campaign GM can process campaign maps.' }, 403);
  }

  // 3. Load and verify target custom map
  const { data: mapRow, error: mapErr } = await adminClient
    .from('campaign_maps')
    .select('*')
    .eq('id', mapId)
    .eq('campaign_id', campaignId)
    .maybeSingle();

  if (mapErr || !mapRow) {
    return jsonResponse({ error: 'Campaign map not found.' }, 404);
  }
  if (mapRow.map_type !== 'custom') {
    return jsonResponse({ error: 'Default shared Night City map cannot be re-tiled per campaign.' }, 400);
  }
  if (!mapRow.original_image_path) {
    return jsonResponse({ error: 'No uploaded source image is attached to this map.' }, 400);
  }

  // 4. Prevent duplicate active runs (15-minute stale lease guard)
  if (
    mapRow.processing_status === 'PROCESSING' &&
    mapRow.processing_started_at &&
    Date.now() - Date.parse(mapRow.processing_started_at) < 15 * 60 * 1000
  ) {
    return jsonResponse(
      {
        error: 'Map tiling is already in progress. Please wait for the active job to complete.',
        status: 'PROCESSING',
        jobId: mapRow.processing_job_id,
      },
      409
    );
  }

  const jobId = `gha-${crypto.randomUUID()}`;

  const { error: lockErr } = await adminClient
    .from('campaign_maps')
    .update({
      processing_status: 'PROCESSING',
      processing_progress: 5,
      processing_error: null,
      processing_job_id: jobId,
      processing_started_at: new Date().toISOString(),
    })
    .eq('id', mapId)
    .eq('campaign_id', campaignId);

  if (lockErr) {
    return jsonResponse({ error: `Unable to lock map for processing: ${lockErr.message}` }, 500);
  }

  // 5. Trigger GitHub Actions `map-tiler.yml` workflow_dispatch
  if (!githubPat || !githubRepo) {
    const msg =
      'Edge Function missing GITHUB_PAT or GITHUB_REPOSITORY secrets. Set them in Supabase Edge Function secrets, or run locally: pnpm run map:process -- --map-id ' +
      mapId +
      ' --campaign-id ' +
      campaignId;
    await adminClient
      .from('campaign_maps')
      .update({ processing_status: 'FAILED', processing_error: msg })
      .eq('id', mapId);
    return jsonResponse({ error: msg }, 500);
  }

  try {
    const ghRes = await fetch(
      `https://api.github.com/repos/${githubRepo}/actions/workflows/map-tiler.yml/dispatches`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${githubPat}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ref: githubRef,
          inputs: {
            map_id: mapId,
            campaign_id: campaignId,
            job_id: jobId,
          },
        }),
      }
    );

    if (!ghRes.ok) {
      const ghErrText = await ghRes.text();
      throw new Error(`GitHub Actions dispatch failed (${ghRes.status}): ${ghErrText}`);
    }

    return jsonResponse(
      {
        ok: true,
        jobId,
        status: 'PROCESSING',
        message: 'Map tiling worker dispatched to GitHub Actions.',
      },
      202
    );
  } catch (dispatchErr) {
    const message = dispatchErr instanceof Error ? dispatchErr.message : String(dispatchErr);
    await adminClient
      .from('campaign_maps')
      .update({ processing_status: 'FAILED', processing_error: message })
      .eq('id', mapId);
    return jsonResponse({ error: message }, 502);
  }
});
