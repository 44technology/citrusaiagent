-- Migration: origin / destination countries + port country & UN/LOCODE (all nullable, no data changes)
ALTER TABLE "PortLocation" ADD COLUMN IF NOT EXISTS "country" TEXT;
ALTER TABLE "PortLocation" ADD COLUMN IF NOT EXISTS "unlocode" TEXT;
ALTER TABLE "Shipment" ADD COLUMN IF NOT EXISTS "originCountry" TEXT;
ALTER TABLE "Shipment" ADD COLUMN IF NOT EXISTS "destinationCountry" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "originCountry" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "destinationCountry" TEXT;
