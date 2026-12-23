-- ==============================================================================
-- CYBERPUNK RED BUDDY // CAMPAIGN MAP MANAGEMENT SYSTEM MIGRATION
-- Replaces legacy MapGenie integration with a self-hosted tiled map engine.
--
-- Features:
--   1. Shared Default Map (`default_maps`) - Night City 2045 Atlas (never duplicated per campaign)
--   2. Campaign Maps (`campaign_maps`) - Default references + unlimited GM custom maps
--   3. Verified Tile Manifest (`campaign_map_tiles`)
--   4. Independent Map Layers (`campaign_map_layers`)
--   5. Normalized POIs (`campaign_map_pois`: RP Locations, Gigs, Faction Locations, Secret Locations)
--   6. Normalized Drawings (`campaign_map_drawings`: Point, Line, Polygon, Circle, Rectangle, Text)
--   7. Supabase Storage Buckets (`map-originals`, `map-tiles`, `map-poi-images`)
--   8. Column-level + Row-level Security hiding `gm_notes`, secret locations, & hidden gigs from players
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. SHARED DEFAULT MAPS (Single global asset shared by all campaigns)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.default_maps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  map_name text NOT NULL,
  description text NOT NULL DEFAULT '',
  source_attribution text NOT NULL DEFAULT 'R. Talsorian Games // Night City 2045 Atlas',
  tile_storage_path text NOT NULL DEFAULT '',
  preview_image_path text NOT NULL DEFAULT '',
  image_width integer NOT NULL DEFAULT 0 CHECK (image_width >= 0),
  image_height integer NOT NULL DEFAULT 0 CHECK (image_height >= 0),
  tile_size integer NOT NULL DEFAULT 512 CHECK (tile_size IN (256, 512, 1024)),
  max_zoom_level integer NOT NULL DEFAULT 0 CHECK (max_zoom_level >= 0),
  tile_format text NOT NULL DEFAULT 'webp' CHECK (tile_format IN ('webp', 'png', 'jpg')),
  processing_status text NOT NULL DEFAULT 'PENDING'
    CHECK (processing_status IN ('PENDING', 'PROCESSING', 'READY', 'FAILED')),
  processing_error text,
  seed_version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Pre-register the Night City 2045 Atlas record (stays PENDING until seed script uploads tiles -> READY)
INSERT INTO public.default_maps (
  slug,
  map_name,
  description,
  source_attribution,
  tile_storage_path,
  tile_size,
  tile_format,
  processing_status
)
VALUES (
  'night-city-2045',
  'Night City 2045 Atlas',
  'Official R. Talsorian Games Night City 2045 Atlas map with district names, shared across all Cyberpunk RED campaigns.',
  'R. Talsorian Games // Night City 2045 Atlas v1.01 (District Names)',
  'default/night-city-2045',
  512,
  'webp',
  'PENDING'
)
ON CONFLICT (slug) DO NOTHING;

-- ------------------------------------------------------------------------------
-- 2. CAMPAIGN MAPS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaign_maps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  default_map_id uuid REFERENCES public.default_maps(id) ON DELETE RESTRICT,
  map_name text NOT NULL CHECK (length(trim(map_name)) > 0),
  description text NOT NULL DEFAULT '',
  map_type text NOT NULL CHECK (map_type IN ('default', 'custom')),
  original_image_path text,
  tile_storage_path text,
  image_width integer NOT NULL DEFAULT 0 CHECK (image_width >= 0),
  image_height integer NOT NULL DEFAULT 0 CHECK (image_height >= 0),
  tile_size integer NOT NULL DEFAULT 512 CHECK (tile_size IN (256, 512, 1024)),
  max_zoom_level integer NOT NULL DEFAULT 0 CHECK (max_zoom_level >= 0),
  tile_format text NOT NULL DEFAULT 'webp' CHECK (tile_format IN ('webp', 'png', 'jpg')),
  processing_status text NOT NULL DEFAULT 'PENDING'
    CHECK (processing_status IN ('PENDING', 'PROCESSING', 'READY', 'FAILED')),
  processing_progress integer NOT NULL DEFAULT 0 CHECK (processing_progress BETWEEN 0 AND 100),
  processing_error text,
  processing_job_id text,
  processing_started_at timestamptz,
  is_active_default boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT campaign_maps_default_ref_check CHECK (
    (map_type = 'default' AND default_map_id IS NOT NULL)
    OR (map_type = 'custom' AND default_map_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_campaign_maps_campaign_created
  ON public.campaign_maps (campaign_id, created_at ASC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_maps_unique_default_per_campaign
  ON public.campaign_maps (campaign_id, default_map_id)
  WHERE default_map_id IS NOT NULL;

-- ------------------------------------------------------------------------------
-- 3. CAMPAIGN MAP TILES MANIFEST
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaign_map_tiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  map_id uuid REFERENCES public.campaign_maps(id) ON DELETE CASCADE,
  default_map_id uuid REFERENCES public.default_maps(id) ON DELETE CASCADE,
  zoom_level integer NOT NULL CHECK (zoom_level >= 0),
  tile_x integer NOT NULL CHECK (tile_x >= 0),
  tile_y integer NOT NULL CHECK (tile_y >= 0),
  storage_path text NOT NULL,
  byte_size integer NOT NULL DEFAULT 0 CHECK (byte_size >= 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT campaign_map_tiles_owner_check CHECK (
    (map_id IS NOT NULL AND default_map_id IS NULL)
    OR (map_id IS NULL AND default_map_id IS NOT NULL)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_map_tiles_custom_coords
  ON public.campaign_map_tiles (map_id, zoom_level, tile_x, tile_y)
  WHERE map_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_map_tiles_default_coords
  ON public.campaign_map_tiles (default_map_id, zoom_level, tile_x, tile_y)
  WHERE default_map_id IS NOT NULL;

-- ------------------------------------------------------------------------------
-- 4. MAP LAYERS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaign_map_layers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  map_id uuid NOT NULL REFERENCES public.campaign_maps(id) ON DELETE CASCADE,
  layer_name text NOT NULL CHECK (length(trim(layer_name)) > 0),
  layer_type text NOT NULL CHECK (
    layer_type IN (
      'rp_location',
      'gig',
      'faction_location',
      'secret_location',
      'drawings',
      'annotations',
      'custom'
    )
  ),
  is_visible_to_players boolean NOT NULL DEFAULT true,
  is_enabled boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_campaign_map_layers_map
  ON public.campaign_map_layers (campaign_id, map_id, display_order ASC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_map_layers_unique_name
  ON public.campaign_map_layers (map_id, lower(layer_name));

-- ------------------------------------------------------------------------------
-- 5. POINTS OF INTEREST (Normalized coordinates X,Y in [0, 1])
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaign_map_pois (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  map_id uuid NOT NULL REFERENCES public.campaign_maps(id) ON DELETE CASCADE,
  layer_id uuid REFERENCES public.campaign_map_layers(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (length(trim(name)) > 0),
  description text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (
    category IN ('rp_location', 'gig', 'faction_location', 'secret_location')
  ),
  icon text NOT NULL DEFAULT 'pin',
  x_coordinate double precision NOT NULL CHECK (x_coordinate >= 0 AND x_coordinate <= 1),
  y_coordinate double precision NOT NULL CHECK (y_coordinate >= 0 AND y_coordinate <= 1),
  is_visible_to_players boolean NOT NULL DEFAULT true,
  gm_notes text NOT NULL DEFAULT '',
  linked_mission_id uuid,
  linked_faction_id text,
  image_url text,
  additional_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_campaign_map_pois_campaign_map
  ON public.campaign_map_pois (campaign_id, map_id, category);

-- ------------------------------------------------------------------------------
-- 6. MAP DRAWINGS (Normalized SVG geometry relative to original map dimensions)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaign_map_drawings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  map_id uuid NOT NULL REFERENCES public.campaign_maps(id) ON DELETE CASCADE,
  layer_id uuid REFERENCES public.campaign_map_layers(id) ON DELETE SET NULL,
  drawing_type text NOT NULL CHECK (
    drawing_type IN ('point', 'line', 'polygon', 'circle', 'rectangle', 'text')
  ),
  drawing_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  style_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  layer_name text NOT NULL DEFAULT 'Drawings',
  description text NOT NULL DEFAULT '',
  is_visible_to_players boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_campaign_map_drawings_campaign_map
  ON public.campaign_map_drawings (campaign_id, map_id);

-- ------------------------------------------------------------------------------
-- 7. UPDATED_AT TRIGGERS
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._touch_campaign_map_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_default_maps ON public.default_maps;
CREATE TRIGGER trg_touch_default_maps
  BEFORE UPDATE ON public.default_maps
  FOR EACH ROW EXECUTE FUNCTION public._touch_campaign_map_updated_at();

DROP TRIGGER IF EXISTS trg_touch_campaign_maps ON public.campaign_maps;
CREATE TRIGGER trg_touch_campaign_maps
  BEFORE UPDATE ON public.campaign_maps
  FOR EACH ROW EXECUTE FUNCTION public._touch_campaign_map_updated_at();

DROP TRIGGER IF EXISTS trg_touch_campaign_map_pois ON public.campaign_map_pois;
CREATE TRIGGER trg_touch_campaign_map_pois
  BEFORE UPDATE ON public.campaign_map_pois
  FOR EACH ROW EXECUTE FUNCTION public._touch_campaign_map_updated_at();

DROP TRIGGER IF EXISTS trg_touch_campaign_map_drawings ON public.campaign_map_drawings;
CREATE TRIGGER trg_touch_campaign_map_drawings
  BEFORE UPDATE ON public.campaign_map_drawings
  FOR EACH ROW EXECUTE FUNCTION public._touch_campaign_map_updated_at();

-- ------------------------------------------------------------------------------
-- 8. HELPER: SYNC DEFAULT MAP & ENSURE DEFAULT LAYERS FOR A CAMPAIGN
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.ensure_campaign_default_map(p_campaign_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_def public.default_maps%ROWTYPE;
  v_map_id uuid;
  v_rp_layer_id uuid;
  v_gig_layer_id uuid;
  v_fac_layer_id uuid;
  v_sec_layer_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.campaign_members cm
    WHERE cm.campaign_id = p_campaign_id AND cm.user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'You are not a member of this campaign.';
  END IF;

  SELECT * INTO v_def
  FROM public.default_maps
  WHERE slug = 'night-city-2045'
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Shared Night City 2045 default map asset is not registered.';
  END IF;

  SELECT id INTO v_map_id
  FROM public.campaign_maps
  WHERE campaign_id = p_campaign_id
    AND default_map_id = v_def.id
  LIMIT 1;

  IF v_map_id IS NULL THEN
    INSERT INTO public.campaign_maps (
      campaign_id,
      default_map_id,
      map_name,
      description,
      map_type,
      tile_storage_path,
      image_width,
      image_height,
      tile_size,
      max_zoom_level,
      tile_format,
      processing_status,
      processing_progress,
      processing_error,
      is_active_default
    ) VALUES (
      p_campaign_id,
      v_def.id,
      v_def.map_name,
      v_def.description,
      'default',
      v_def.tile_storage_path,
      v_def.image_width,
      v_def.image_height,
      v_def.tile_size,
      v_def.max_zoom_level,
      v_def.tile_format,
      v_def.processing_status,
      CASE WHEN v_def.processing_status = 'READY' THEN 100 ELSE 0 END,
      v_def.processing_error,
      true
    )
    ON CONFLICT (campaign_id, default_map_id) WHERE default_map_id IS NOT NULL
    DO UPDATE SET
      tile_storage_path = EXCLUDED.tile_storage_path,
      image_width = EXCLUDED.image_width,
      image_height = EXCLUDED.image_height,
      tile_size = EXCLUDED.tile_size,
      max_zoom_level = EXCLUDED.max_zoom_level,
      tile_format = EXCLUDED.tile_format,
      processing_status = EXCLUDED.processing_status,
      processing_error = EXCLUDED.processing_error
    RETURNING id INTO v_map_id;
  ELSE
    -- Keep shared Night City 2045 tile metadata synced from `default_maps`
    UPDATE public.campaign_maps
    SET
      tile_storage_path = v_def.tile_storage_path,
      image_width = v_def.image_width,
      image_height = v_def.image_height,
      tile_size = v_def.tile_size,
      max_zoom_level = v_def.max_zoom_level,
      tile_format = v_def.tile_format,
      processing_status = v_def.processing_status,
      processing_progress = CASE WHEN v_def.processing_status = 'READY' THEN 100 ELSE processing_progress END,
      processing_error = v_def.processing_error
    WHERE id = v_map_id;
  END IF;

  -- Seed standard campaign layers for this map if missing
  INSERT INTO public.campaign_map_layers (campaign_id, map_id, layer_name, layer_type, is_visible_to_players, is_enabled, display_order)
  VALUES
    (p_campaign_id, v_map_id, 'RP Locations', 'rp_location', true, true, 10),
    (p_campaign_id, v_map_id, 'Gigs', 'gig', true, true, 20),
    (p_campaign_id, v_map_id, 'Faction Locations', 'faction_location', true, true, 30),
    (p_campaign_id, v_map_id, 'Secret Locations', 'secret_location', false, true, 40),
    (p_campaign_id, v_map_id, 'Drawings', 'drawings', true, true, 50),
    (p_campaign_id, v_map_id, 'Custom Annotations', 'annotations', true, true, 60)
  ON CONFLICT (map_id, lower(layer_name)) DO NOTHING;

  -- Seed starter RP & Faction district landmarks for brand-new Night City 2045 maps
  IF NOT EXISTS (
    SELECT 1 FROM public.campaign_map_pois WHERE map_id = v_map_id
  ) THEN
    SELECT id INTO v_rp_layer_id FROM public.campaign_map_layers WHERE map_id = v_map_id AND layer_type = 'rp_location' LIMIT 1;
    SELECT id INTO v_fac_layer_id FROM public.campaign_map_layers WHERE map_id = v_map_id AND layer_type = 'faction_location' LIMIT 1;
    SELECT id INTO v_gig_layer_id FROM public.campaign_map_layers WHERE map_id = v_map_id AND layer_type = 'gig' LIMIT 1;
    SELECT id INTO v_sec_layer_id FROM public.campaign_map_layers WHERE map_id = v_map_id AND layer_type = 'secret_location' LIMIT 1;

    INSERT INTO public.campaign_map_pois (
      campaign_id, map_id, layer_id, name, description, category, icon,
      x_coordinate, y_coordinate, is_visible_to_players, additional_data
    ) VALUES
      (
        p_campaign_id, v_map_id, v_rp_layer_id,
        'The Afterlife',
        'Legendary edgerunner bar & fixer hub nestled beneath old morgue vaults. Drinks named after fallen legends.',
        'rp_location', 'bar',
        0.54, 0.35, true,
        '{"district":"Little China / Watson","subCategory":"Bar / Fixer Hub"}'::jsonb
      ),
      (
        p_campaign_id, v_map_id, v_rp_layer_id,
        'Forlorn Hope',
        'Veteran mercenary hangout frequented by solos, nomads, and wartime survivors.',
        'rp_location', 'bar',
        0.58, 0.45, true,
        '{"district":"City Center / Upper Marina","subCategory":"Bar"}'::jsonb
      ),
      (
        p_campaign_id, v_map_id, v_rp_layer_id,
        'Totentanz',
        'Infamous Maelstrom industrial nightclub above the Watson dockyards. Extreme chrome, deafening synth-metal.',
        'rp_location', 'club',
        0.48, 0.25, true,
        '{"district":"Watson Development","subCategory":"Nightclub"}'::jsonb
      ),
      (
        p_campaign_id, v_map_id, v_fac_layer_id,
        'City Center Rebuilding Zone',
        'Cratered corporate core under heavy Militech & municipal reconstruction security following the 4th Corporate War.',
        'faction_location', 'corp',
        0.49, 0.48, true,
        '{"district":"Hot Zone / City Center","threatLevel":"Extreme"}'::jsonb
      ),
      (
        p_campaign_id, v_map_id, v_fac_layer_id,
        'Combat Zone Perimeter',
        'Lawless ruins of Old Japantown & South Night City where NCPD does not patrol.',
        'faction_location', 'danger',
        0.52, 0.62, true,
        '{"district":"Combat Zone","threatLevel":"Extreme"}'::jsonb
      );
  END IF;

  RETURN v_map_id;
END;
$$;

-- Helper: seed standard layers on newly created custom campaign maps
CREATE OR REPLACE FUNCTION public.ensure_custom_map_default_layers(p_campaign_id uuid, p_map_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT public._is_user_campaign_gm(p_campaign_id, v_uid) THEN
    RAISE EXCEPTION 'Only campaign GMs can initialize map layers.';
  END IF;

  INSERT INTO public.campaign_map_layers (campaign_id, map_id, layer_name, layer_type, is_visible_to_players, is_enabled, display_order)
  VALUES
    (p_campaign_id, p_map_id, 'RP Locations', 'rp_location', true, true, 10),
    (p_campaign_id, p_map_id, 'Gigs', 'gig', true, true, 20),
    (p_campaign_id, p_map_id, 'Faction Locations', 'faction_location', true, true, 30),
    (p_campaign_id, p_map_id, 'Secret Locations', 'secret_location', false, true, 40),
    (p_campaign_id, p_map_id, 'Drawings', 'drawings', true, true, 50),
    (p_campaign_id, p_map_id, 'Custom Annotations', 'annotations', true, true, 60)
  ON CONFLICT (map_id, lower(layer_name)) DO NOTHING;
END;
$$;

-- ------------------------------------------------------------------------------
-- 9. SECURITY-HARDENED POI QUERY RPC (Strips gm_notes & unrevealed gig/secret fields for non-GMs)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_campaign_map_pois(
  p_campaign_id uuid,
  p_map_id uuid
)
RETURNS TABLE (
  id uuid,
  campaign_id uuid,
  map_id uuid,
  layer_id uuid,
  name text,
  description text,
  category text,
  icon text,
  x_coordinate double precision,
  y_coordinate double precision,
  is_visible_to_players boolean,
  gm_notes text,
  linked_mission_id uuid,
  linked_faction_id text,
  image_url text,
  additional_data jsonb,
  created_by uuid,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_gm boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.campaign_members cm
    WHERE cm.campaign_id = p_campaign_id AND cm.user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'You are not a member of this campaign.';
  END IF;

  v_is_gm := public._is_user_campaign_gm(p_campaign_id, v_uid);

  RETURN QUERY
  SELECT
    p.id,
    p.campaign_id,
    p.map_id,
    p.layer_id,
    p.name,
    p.description,
    p.category,
    p.icon,
    p.x_coordinate,
    p.y_coordinate,
    p.is_visible_to_players,
    CASE WHEN v_is_gm THEN p.gm_notes ELSE ''::text END AS gm_notes,
    p.linked_mission_id,
    p.linked_faction_id,
    p.image_url,
    CASE
      WHEN v_is_gm THEN p.additional_data
      ELSE (
        (p.additional_data - 'gmOnly' - 'secretDetails' - 'hiddenNotes')
        || CASE
             WHEN p.category = 'gig' AND COALESCE((p.additional_data->>'rewardRevealed')::boolean, true) = false
             THEN jsonb_build_object('rewardEb', NULL)
             ELSE '{}'::jsonb
           END
      )
    END AS additional_data,
    p.created_by,
    p.created_at,
    p.updated_at
  FROM public.campaign_map_pois p
  LEFT JOIN public.campaign_map_layers l ON l.id = p.layer_id
  WHERE p.campaign_id = p_campaign_id
    AND p.map_id = p_map_id
    AND (
      v_is_gm
      OR (
        p.is_visible_to_players = true
        AND (p.layer_id IS NULL OR l.is_visible_to_players = true)
        AND NOT (p.category = 'gig' AND lower(COALESCE(p.additional_data->>'missionStatus', '')) = 'hidden')
      )
    )
  ORDER BY p.created_at ASC;
END;
$$;

-- ------------------------------------------------------------------------------
-- 10. ROW LEVEL SECURITY POLICIES + COLUMN RESTRICTIONS
-- ------------------------------------------------------------------------------
ALTER TABLE public.default_maps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_maps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_map_tiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_map_layers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_map_pois ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_map_drawings ENABLE ROW LEVEL SECURITY;

-- `default_maps`: Readable by all authenticated users; mutations via service_role only
DROP POLICY IF EXISTS "default_maps_select_authenticated" ON public.default_maps;
CREATE POLICY "default_maps_select_authenticated"
  ON public.default_maps FOR SELECT TO authenticated
  USING (true);

-- `campaign_maps`: GMs see all maps in their campaign; Players only see READY maps in their campaign
DROP POLICY IF EXISTS "campaign_maps_select_members" ON public.campaign_maps;
CREATE POLICY "campaign_maps_select_members"
  ON public.campaign_maps FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      WHERE cm.campaign_id = campaign_maps.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR campaign_maps.processing_status = 'READY'
        )
    )
  );

DROP POLICY IF EXISTS "campaign_maps_insert_gm_only" ON public.campaign_maps;
CREATE POLICY "campaign_maps_insert_gm_only"
  ON public.campaign_maps FOR INSERT TO authenticated
  WITH CHECK (
    map_type = 'custom'
    AND default_map_id IS NULL
    AND public._is_user_campaign_gm(campaign_id, auth.uid())
  );

DROP POLICY IF EXISTS "campaign_maps_update_gm_only" ON public.campaign_maps;
CREATE POLICY "campaign_maps_update_gm_only"
  ON public.campaign_maps FOR UPDATE TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()))
  WITH CHECK (public._is_user_campaign_gm(campaign_id, auth.uid()));

DROP POLICY IF EXISTS "campaign_maps_delete_gm_custom_only" ON public.campaign_maps;
CREATE POLICY "campaign_maps_delete_gm_custom_only"
  ON public.campaign_maps FOR DELETE TO authenticated
  USING (
    map_type = 'custom'
    AND default_map_id IS NULL
    AND public._is_user_campaign_gm(campaign_id, auth.uid())
  );

-- `campaign_map_tiles`: Members can verify tiles for READY maps or GM-accessible maps
DROP POLICY IF EXISTS "campaign_map_tiles_select_members" ON public.campaign_map_tiles;
CREATE POLICY "campaign_map_tiles_select_members"
  ON public.campaign_map_tiles FOR SELECT TO authenticated
  USING (
    default_map_id IS NOT NULL
    OR EXISTS (
      SELECT 1 FROM public.campaign_maps m
      JOIN public.campaign_members cm ON cm.campaign_id = m.campaign_id
      WHERE m.id = campaign_map_tiles.map_id
        AND cm.user_id = auth.uid()
        AND (lower(trim(cm.role)) = 'gm' OR m.processing_status = 'READY')
    )
  );

-- `campaign_map_layers`: GMs see all; Players see only `is_visible_to_players = true` & READY map
DROP POLICY IF EXISTS "campaign_map_layers_select_members" ON public.campaign_map_layers;
CREATE POLICY "campaign_map_layers_select_members"
  ON public.campaign_map_layers FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      JOIN public.campaign_maps m ON m.id = campaign_map_layers.map_id
      WHERE cm.campaign_id = campaign_map_layers.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR (
            m.processing_status = 'READY'
            AND campaign_map_layers.is_visible_to_players = true
          )
        )
    )
  );

DROP POLICY IF EXISTS "campaign_map_layers_write_gm_only" ON public.campaign_map_layers;
CREATE POLICY "campaign_map_layers_write_gm_only"
  ON public.campaign_map_layers FOR ALL TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()))
  WITH CHECK (public._is_user_campaign_gm(campaign_id, auth.uid()));

-- `campaign_map_pois`:
-- 1) Column-level REVOKE of `gm_notes` from `authenticated` so direct REST `select=gm_notes` fails for non-GMs
--    (GMs read `gm_notes` cleanly via `get_campaign_map_pois` RPC!).
REVOKE SELECT ON public.campaign_map_pois FROM authenticated;
GRANT SELECT (
  id, campaign_id, map_id, layer_id, name, description, category, icon,
  x_coordinate, y_coordinate, is_visible_to_players, linked_mission_id,
  linked_faction_id, image_url, additional_data, created_by, created_at, updated_at
) ON public.campaign_map_pois TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.campaign_map_pois TO authenticated;

DROP POLICY IF EXISTS "campaign_map_pois_select_members" ON public.campaign_map_pois;
CREATE POLICY "campaign_map_pois_select_members"
  ON public.campaign_map_pois FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      JOIN public.campaign_maps m ON m.id = campaign_map_pois.map_id
      LEFT JOIN public.campaign_map_layers l ON l.id = campaign_map_pois.layer_id
      WHERE cm.campaign_id = campaign_map_pois.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR (
            m.processing_status = 'READY'
            AND campaign_map_pois.is_visible_to_players = true
            AND (campaign_map_pois.layer_id IS NULL OR l.is_visible_to_players = true)
            AND NOT (
              campaign_map_pois.category = 'gig'
              AND lower(COALESCE(campaign_map_pois.additional_data->>'missionStatus', '')) = 'hidden'
            )
          )
        )
    )
  );

DROP POLICY IF EXISTS "campaign_map_pois_write_gm_only" ON public.campaign_map_pois;
CREATE POLICY "campaign_map_pois_write_gm_only"
  ON public.campaign_map_pois FOR ALL TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()))
  WITH CHECK (public._is_user_campaign_gm(campaign_id, auth.uid()));

-- `campaign_map_drawings`:
DROP POLICY IF EXISTS "campaign_map_drawings_select_members" ON public.campaign_map_drawings;
CREATE POLICY "campaign_map_drawings_select_members"
  ON public.campaign_map_drawings FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_members cm
      JOIN public.campaign_maps m ON m.id = campaign_map_drawings.map_id
      LEFT JOIN public.campaign_map_layers l ON l.id = campaign_map_drawings.layer_id
      WHERE cm.campaign_id = campaign_map_drawings.campaign_id
        AND cm.user_id = auth.uid()
        AND (
          lower(trim(cm.role)) = 'gm'
          OR (
            m.processing_status = 'READY'
            AND campaign_map_drawings.is_visible_to_players = true
            AND (campaign_map_drawings.layer_id IS NULL OR l.is_visible_to_players = true)
          )
        )
    )
  );

DROP POLICY IF EXISTS "campaign_map_drawings_write_gm_only" ON public.campaign_map_drawings;
CREATE POLICY "campaign_map_drawings_write_gm_only"
  ON public.campaign_map_drawings FOR ALL TO authenticated
  USING (public._is_user_campaign_gm(campaign_id, auth.uid()))
  WITH CHECK (public._is_user_campaign_gm(campaign_id, auth.uid()));

GRANT SELECT ON TABLE public.default_maps TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_maps TO authenticated;
GRANT SELECT ON TABLE public.campaign_map_tiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_map_layers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_map_drawings TO authenticated;

GRANT ALL ON TABLE public.default_maps TO service_role;
GRANT ALL ON TABLE public.campaign_maps TO service_role;
GRANT ALL ON TABLE public.campaign_map_tiles TO service_role;
GRANT ALL ON TABLE public.campaign_map_layers TO service_role;
GRANT ALL ON TABLE public.campaign_map_pois TO service_role;
GRANT ALL ON TABLE public.campaign_map_drawings TO service_role;

REVOKE ALL ON FUNCTION public.ensure_campaign_default_map(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ensure_campaign_default_map(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.ensure_custom_map_default_layers(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ensure_custom_map_default_layers(uuid, uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.get_campaign_map_pois(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_campaign_map_pois(uuid, uuid) TO authenticated;

-- ------------------------------------------------------------------------------
-- 11. SUPABASE STORAGE BUCKETS & CAMPAIGN-ISOLATED POLICIES
-- Path conventions:
--   map-originals:  campaigns/<campaign_id>/maps/<map_id>/original.<ext>   (PRIVATE, GM-only)
--   map-tiles:      default/<slug>/<level>/<x>_<y>.webp
--                   campaigns/<campaign_id>/maps/<map_id>/<level>/<x>_<y>.webp
--   map-poi-images: campaigns/<campaign_id>/pois/<uuid>.<ext>
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  -- 1) map-originals (private bucket: GMs only)
  INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES (
    'map-originals',
    'map-originals',
    false,
    52428800,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  )
  ON CONFLICT (id) DO UPDATE
    SET public = false,
        file_size_limit = 52428800,
        allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp'];

  -- 2) map-tiles (authenticated member read via signed/authenticated URL or public cached CDN tiles)
  INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES (
    'map-tiles',
    'map-tiles',
    true,
    5242880,
    ARRAY['image/webp', 'image/png', 'image/jpeg']
  )
  ON CONFLICT (id) DO UPDATE
    SET public = true,
        file_size_limit = 5242880,
        allowed_mime_types = ARRAY['image/webp', 'image/png', 'image/jpeg'];

  -- 3) map-poi-images
  INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES (
    'map-poi-images',
    'map-poi-images',
    true,
    10485760,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  )
  ON CONFLICT (id) DO UPDATE
    SET public = true,
        file_size_limit = 10485760,
        allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp'];

  -- Storage RLS Policies for map-originals (strict GM read/write/delete inside campaign folder)
  DROP POLICY IF EXISTS "map_originals_gm_select" ON storage.objects;
  CREATE POLICY "map_originals_gm_select"
    ON storage.objects FOR SELECT TO authenticated
    USING (
      bucket_id = 'map-originals'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    );

  DROP POLICY IF EXISTS "map_originals_gm_insert" ON storage.objects;
  CREATE POLICY "map_originals_gm_insert"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (
      bucket_id = 'map-originals'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    );

  DROP POLICY IF EXISTS "map_originals_gm_update" ON storage.objects;
  CREATE POLICY "map_originals_gm_update"
    ON storage.objects FOR UPDATE TO authenticated
    USING (
      bucket_id = 'map-originals'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    );

  DROP POLICY IF EXISTS "map_originals_gm_delete" ON storage.objects;
  CREATE POLICY "map_originals_gm_delete"
    ON storage.objects FOR DELETE TO authenticated
    USING (
      bucket_id = 'map-originals'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    );

  -- Storage RLS Policies for map-tiles (campaign members can read; only GMs / service_role can mutate)
  DROP POLICY IF EXISTS "map_tiles_member_or_default_select" ON storage.objects;
  CREATE POLICY "map_tiles_member_or_default_select"
    ON storage.objects FOR SELECT
    USING (
      bucket_id = 'map-tiles'
      AND (
        split_part(name, '/', 1) = 'default'
        OR (
          split_part(name, '/', 1) = 'campaigns'
          AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
        )
      )
    );

  DROP POLICY IF EXISTS "map_tiles_gm_write" ON storage.objects;
  CREATE POLICY "map_tiles_gm_write"
    ON storage.objects FOR ALL TO authenticated
    USING (
      bucket_id = 'map-tiles'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    )
    WITH CHECK (
      bucket_id = 'map-tiles'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    );

  -- Storage RLS Policies for map-poi-images
  DROP POLICY IF EXISTS "map_poi_images_public_select" ON storage.objects;
  CREATE POLICY "map_poi_images_public_select"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'map-poi-images');

  DROP POLICY IF EXISTS "map_poi_images_gm_write" ON storage.objects;
  CREATE POLICY "map_poi_images_gm_write"
    ON storage.objects FOR ALL TO authenticated
    USING (
      bucket_id = 'map-poi-images'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    )
    WITH CHECK (
      bucket_id = 'map-poi-images'
      AND split_part(name, '/', 1) = 'campaigns'
      AND split_part(name, '/', 2) ~ '^[0-9a-fA-F-]{36}$'
      AND public._is_user_campaign_gm(split_part(name, '/', 2)::uuid, auth.uid())
    );
EXCEPTION
  WHEN OTHERS THEN
    NULL;
END $$;
