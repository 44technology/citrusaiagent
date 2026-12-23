-- One-off cleanup: empty strings -> NULL for shipment identifiers (so unique indexes stop colliding).
-- Only blanks are touched; real values are not changed.
UPDATE "Shipment" SET "containerNumber" = NULL WHERE "containerNumber" IS NOT NULL AND btrim("containerNumber") = '';
UPDATE "Shipment" SET "bolNumber"       = NULL WHERE "bolNumber"       IS NOT NULL AND btrim("bolNumber")       = '';
UPDATE "Shipment" SET "soNumber"        = NULL WHERE "soNumber"        IS NOT NULL AND btrim("soNumber")        = '';
UPDATE "Shipment" SET "poNumber"        = NULL WHERE "poNumber"        IS NOT NULL AND btrim("poNumber")        = '';
UPDATE "Shipment" SET "sealNumber"      = NULL WHERE "sealNumber"      IS NOT NULL AND btrim("sealNumber")      = '';
