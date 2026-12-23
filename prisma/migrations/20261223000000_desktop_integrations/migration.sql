CREATE TABLE "SpotifyConnection" (
  "key" TEXT NOT NULL,
  "refreshToken" TEXT,
  "playlistId" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SpotifyConnection_pkey" PRIMARY KEY ("key")
);

UPDATE "SiteSettings"
SET "values" = jsonb_set("values", '{visibleApps}',
  ("values"->'visibleApps') || (
    SELECT COALESCE(jsonb_agg(id), '[]'::jsonb)
    FROM unnest(ARRAY['music','github','stats']) AS id
    WHERE NOT (("values"->'visibleApps') ? id)
  ))
WHERE jsonb_typeof("values"->'visibleApps') = 'array';
