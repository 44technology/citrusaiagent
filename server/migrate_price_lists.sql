-- Weekly price lists. Safe to re-run. (`npx prisma db push` does the same.)
CREATE TABLE IF NOT EXISTS "PriceList" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "companyId" TEXT NOT NULL, "market" TEXT NOT NULL, "weekStart" TIMESTAMP(3) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'USD', "terms" TEXT, "notes" TEXT, "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS "PriceList_companyId_market_weekStart_key" ON "PriceList"("companyId","market","weekStart");
CREATE TABLE IF NOT EXISTS "PriceListItem" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "priceListId" TEXT NOT NULL REFERENCES "PriceList"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "itemCode" TEXT, "product" TEXT, "variety" TEXT, "salesUnit" TEXT, "origin" TEXT, "size" TEXT, "availableQty" TEXT,
  "price" DOUBLE PRECISION, "deliveryTerms" TEXT, "grade" TEXT, "packingNotes" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS "PriceListItem_priceListId_idx" ON "PriceListItem"("priceListId");
