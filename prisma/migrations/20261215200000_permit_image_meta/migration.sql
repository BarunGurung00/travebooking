-- Additive: accessibility + attribution metadata for permit/category images.
ALTER TABLE `Permit` ADD COLUMN `imageAlt` VARCHAR(191) NULL;
ALTER TABLE `Permit` ADD COLUMN `imageCredit` VARCHAR(191) NULL;
