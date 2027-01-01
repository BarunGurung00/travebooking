-- Additive: advance-application list, guide ratio, and garbage deposit.
ALTER TABLE `Permit`
    ADD COLUMN `advanceNationalities` JSON NULL,
    ADD COLUMN `advanceApplicationNote` TEXT NULL,
    ADD COLUMN `guideRatio` VARCHAR(191) NULL,
    ADD COLUMN `garbageDeposit` TEXT NULL;
