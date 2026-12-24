UPDATE "SiteSettings"
SET "values" = jsonb_set(
  jsonb_set("values", '{visibleApps}',
    CASE WHEN ("values"->'visibleApps') ? 'earth' THEN "values"->'visibleApps'
      ELSE COALESCE("values"->'visibleApps', '[]'::jsonb) || '["earth"]'::jsonb END),
  '{shortcuts}',
    CASE WHEN ("values"->'shortcuts') ? 'earth' THEN COALESCE("values"->'shortcuts', '[]'::jsonb)
      ELSE COALESCE("values"->'shortcuts', '[]'::jsonb) || '["earth"]'::jsonb END)
WHERE "key" = 'site';
