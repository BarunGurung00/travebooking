-- Additive: dynamic duration / re-entry / payment / advance-notice fields.
ALTER TABLE `Permit`
    ADD COLUMN `durationType` VARCHAR(191) NULL,
    ADD COLUMN `baseDurationDays` INTEGER NULL,
    ADD COLUMN `maxDurationDays` INTEGER NULL,
    ADD COLUMN `reentryRule` TEXT NULL,
    ADD COLUMN `paymentMethod` TEXT NULL,
    ADD COLUMN `advanceNoticeDays` VARCHAR(191) NULL;
