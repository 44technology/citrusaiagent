-- Migration: FollowUp (admin-only sales follow-up tracker)
CREATE TABLE IF NOT EXISTS "FollowUp" (
  "id"          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "region"      TEXT,
  "company"     TEXT NOT NULL,
  "commodity"   TEXT,
  "blueBook"    INTEGER,
  "contactName" TEXT,
  "email"       TEXT,
  "phone"       TEXT,
  "notes"       TEXT,
  "comments"    TEXT,
  "companyId"   TEXT,
  "createdBy"   TEXT,
  "updatedBy"   TEXT,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "FollowUp_companyId_idx" ON "FollowUp"("companyId");
