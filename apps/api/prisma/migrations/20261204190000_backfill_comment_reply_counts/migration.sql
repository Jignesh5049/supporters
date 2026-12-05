-- Backfill `comments.reply_count` across all depths now that nested replies are supported
-- and `reply_count` tracks direct live replies on any comment (not only top-level comments).
UPDATE "comments" c
SET "reply_count" = counts."cnt"
FROM (
  SELECT "parent_id", COUNT(*)::int AS "cnt"
  FROM "comments"
  WHERE "parent_id" IS NOT NULL AND "deleted_at" IS NULL
  GROUP BY "parent_id"
) counts
WHERE c."id" = counts."parent_id"
  AND c."reply_count" IS DISTINCT FROM counts."cnt";

UPDATE "comments" c
SET "reply_count" = 0
WHERE c."reply_count" <> 0
  AND NOT EXISTS (
    SELECT 1
    FROM "comments" r
    WHERE r."parent_id" = c."id" AND r."deleted_at" IS NULL
  );
