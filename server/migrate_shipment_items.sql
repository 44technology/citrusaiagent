-- Cargo lines for mixed loads (truck with several products/varieties) + truck plate. Safe to re-run.
ALTER TABLE "Shipment" ADD COLUMN IF NOT EXISTS "truckPlate" TEXT;
CREATE TABLE IF NOT EXISTS "ShipmentItem" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "shipmentId" TEXT NOT NULL REFERENCES "Shipment"("id") ON DELETE CASCADE,
  "product" TEXT, "variety" TEXT, "packaging" TEXT,
  "boxes" INTEGER, "netWeight" DOUBLE PRECISION, "grossWeight" DOUBLE PRECISION,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ShipmentItem_shipmentId_idx" ON "ShipmentItem"("shipmentId");
