-- Additive: explicit checkpoint locations field, copied from the old checkedAt JSON.
ALTER TABLE `Permit` ADD COLUMN `checkpoints` JSON NULL;
UPDATE `Permit` SET `checkpoints` = `checkedAt` WHERE `checkedAt` IS NOT NULL;
