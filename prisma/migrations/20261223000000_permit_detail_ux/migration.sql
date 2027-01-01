-- Additive: location-mode, location role badges, and permit-level VAT note.
ALTER TABLE `Permit`
    ADD COLUMN `locationMode` VARCHAR(191) NULL,
    ADD COLUMN `vatNote` TEXT NULL;

ALTER TABLE `PermitLocation` ADD COLUMN `role` VARCHAR(191) NULL;
