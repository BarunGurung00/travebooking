-- Additive: explicit traveller rules + structured rate rows.
ALTER TABLE `Permit`
    ADD COLUMN `minGroup` INTEGER NULL,
    ADD COLUMN `guideRequired` BOOLEAN NULL,
    ADD COLUMN `childPolicy` TEXT NULL,
    ADD COLUMN `nrnPolicy` TEXT NULL;

ALTER TABLE `TrekDetail` ADD COLUMN `permitVariants` JSON NULL;

CREATE TABLE `PermitRate` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `permitId` INTEGER NOT NULL,
    `nationality` VARCHAR(191) NOT NULL DEFAULT 'any',
    `label` VARCHAR(191) NULL,
    `season` VARCHAR(191) NULL,
    `days` INTEGER NULL,
    `amount` DOUBLE NULL,
    `currency` VARCHAR(191) NULL,
    `unit` VARCHAR(191) NULL,
    `note` TEXT NULL,
    `displayOrder` INTEGER NOT NULL DEFAULT 0,

    INDEX `PermitRate_permitId_displayOrder_idx`(`permitId`, `displayOrder`),
    INDEX `PermitRate_permitId_nationality_idx`(`permitId`, `nationality`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `PermitRate`
    ADD CONSTRAINT `PermitRate_permitId_fkey`
    FOREIGN KEY (`permitId`) REFERENCES `Permit`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;
