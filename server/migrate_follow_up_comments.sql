-- Migration: FollowUpComment (dated comment history). Existing FollowUp rows are NOT changed;
-- their current "comments" text is copied once as the first history entry.
CREATE TABLE IF NOT EXISTS "FollowUpComment" (
  "id"         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "followUpId" TEXT NOT NULL REFERENCES "FollowUp"("id") ON DELETE CASCADE,
  "text"       TEXT NOT NULL,
  "author"     TEXT,
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "FollowUpComment_followUpId_idx" ON "FollowUpComment"("followUpId");

INSERT INTO "FollowUpComment" ("followUpId","text","author","createdAt")
SELECT f."id", f."comments", COALESCE(f."updatedBy", f."createdBy"), f."createdAt"
FROM "FollowUp" f
WHERE f."comments" IS NOT NULL AND btrim(f."comments") <> ''
  AND NOT EXISTS (SELECT 1 FROM "FollowUpComment" c WHERE c."followUpId" = f."id");
