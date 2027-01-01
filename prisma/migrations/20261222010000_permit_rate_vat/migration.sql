-- Additive: optional VAT note per structured rate row.
ALTER TABLE `PermitRate` ADD COLUMN `vatNote` TEXT NULL;
