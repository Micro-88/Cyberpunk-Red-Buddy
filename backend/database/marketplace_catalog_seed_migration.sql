-- Campaign-scoped, GM-authorized, idempotent Marketplace catalog import.
-- This migration does not insert catalog data or change purchases/inventories.

CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_marketplace_items_catalog_source
  ON public.campaign_marketplace_items (
    campaign_id,
    (item_data ->> 'catalogSourceId')
  )
  WHERE item_data ? 'catalogSourceId';

CREATE OR REPLACE FUNCTION public.seed_campaign_marketplace_catalog(
  p_campaign_id uuid,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_total integer;
  v_inserted integer;
  v_imported_categories jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to seed a Marketplace catalog.'
      USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.campaign_members cm
    WHERE cm.campaign_id = p_campaign_id
      AND cm.user_id = v_user_id
      AND lower(trim(COALESCE(cm.role, ''))) = 'gm'
  ) THEN
    RAISE EXCEPTION 'Only the GM of the selected campaign can seed its Marketplace.'
      USING ERRCODE = '42501';
  END IF;

  IF p_campaign_id IS NULL
     OR p_items IS NULL
     OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) = 0
     OR jsonb_array_length(p_items) > 2000 THEN
    RAISE EXCEPTION 'A campaign and between 1 and 2000 catalog items are required.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items) AS item(
      "sourceId" text,
      "seedCategory" text,
      "itemName" text,
      "itemType" text,
      category text,
      description text,
      price numeric,
      "itemData" jsonb,
      "imageUrl" text,
      "isAvailable" boolean
    )
    WHERE NULLIF(trim(item."sourceId"), '') IS NULL
       OR length(item."sourceId") > 200
       OR item."seedCategory" IS NULL
       OR item."seedCategory" NOT IN (
         'weapons',
         'armor',
         'cyberware',
         'clothing_fashion',
         'gear_general',
         'ammunition_accessories',
         'medical_consumables',
         'miscellaneous'
       )
       OR NULLIF(trim(item."itemName"), '') IS NULL
       OR NULLIF(trim(item."itemType"), '') IS NULL
       OR item.category IS NULL
       OR item.category NOT IN (
         'weapons',
         'armor',
         'clothing',
         'gear',
         'cyberware',
         'consumables',
         'vehicles',
         'other'
       )
       OR item.description IS NULL
       OR item.price IS NULL
       OR item.price < 0
       OR item."itemData" IS NULL
       OR jsonb_typeof(item."itemData") <> 'object'
       OR item."isAvailable" IS NULL
  ) THEN
    RAISE EXCEPTION 'Catalog contains an item with invalid or incomplete fields.';
  END IF;

  IF (
    SELECT count(*) <> count(DISTINCT item."sourceId")
    FROM jsonb_to_recordset(p_items) AS item("sourceId" text)
  ) THEN
    RAISE EXCEPTION 'Catalog source identifiers must be unique within an import.';
  END IF;

  v_total := jsonb_array_length(p_items);

  WITH parsed AS (
    SELECT
      trim(item."sourceId") AS source_id,
      item."seedCategory" AS seed_category,
      trim(item."itemName") AS item_name,
      trim(item."itemType") AS item_type,
      item.category,
      trim(item.description) AS description,
      round(item.price)::integer AS price,
      item."itemData" AS item_data,
      NULLIF(trim(item."imageUrl"), '') AS image_url,
      item."isAvailable" AS is_available
    FROM jsonb_to_recordset(p_items) AS item(
      "sourceId" text,
      "seedCategory" text,
      "itemName" text,
      "itemType" text,
      category text,
      description text,
      price numeric,
      "itemData" jsonb,
      "imageUrl" text,
      "isAvailable" boolean
    )
  ),
  inserted AS (
    INSERT INTO public.campaign_marketplace_items (
      campaign_id,
      item_name,
      item_type,
      description,
      price,
      item_data,
      image_url,
      is_available,
      created_by
    )
    SELECT
      p_campaign_id,
      item.item_name,
      item.item_type,
      item.description,
      item.price,
      item.item_data || jsonb_build_object(
        'category', item.category,
        'catalogSourceId', item.source_id,
        'catalogSeedCategory', item.seed_category
      ),
      item.image_url,
      item.is_available,
      v_user_id
    FROM parsed item
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.campaign_marketplace_items existing
      WHERE existing.campaign_id = p_campaign_id
        AND lower(trim(existing.item_name)) = lower(trim(item.item_name))
        AND lower(COALESCE(existing.item_data ->> 'category', '')) = item.category
        AND NOT (COALESCE(existing.item_data, '{}'::jsonb) ? 'catalogSourceId')
    )
    ON CONFLICT (
      campaign_id,
      (item_data ->> 'catalogSourceId')
    )
    WHERE item_data ? 'catalogSourceId'
    DO NOTHING
    RETURNING item_data ->> 'catalogSeedCategory' AS seed_category
  ),
  inserted_summary AS (
    SELECT count(*)::integer AS inserted_count FROM inserted
  ),
  categories_summary AS (
    SELECT COALESCE(
      jsonb_agg(category ORDER BY category),
      '[]'::jsonb
    ) AS categories
    FROM (
      SELECT DISTINCT seed_category AS category
      FROM inserted
    ) imported_categories
  )
  SELECT inserted_summary.inserted_count, categories_summary.categories
    INTO v_inserted, v_imported_categories
  FROM inserted_summary
  CROSS JOIN categories_summary;

  RETURN jsonb_build_object(
    'inserted_count', v_inserted,
    'skipped_count', v_total - v_inserted,
    'failed_count', 0,
    'imported_categories', v_imported_categories
  );
END;
$$;

REVOKE ALL ON FUNCTION public.seed_campaign_marketplace_catalog(uuid, jsonb)
  FROM PUBLIC;
REVOKE ALL ON FUNCTION public.seed_campaign_marketplace_catalog(uuid, jsonb)
  FROM anon;
GRANT EXECUTE ON FUNCTION public.seed_campaign_marketplace_catalog(uuid, jsonb)
  TO authenticated;
