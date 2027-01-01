-- Additive: individual permit page structure (images, locations, rules, feedback).
ALTER TABLE `Permit`
    ADD COLUMN `groupNote` TEXT NULL,
    ADD COLUMN `extensionRule` TEXT NULL,
    ADD COLUMN `approvalChain` JSON NULL,
    ADD COLUMN `overlapNotes` JSON NULL;

ALTER TABLE `PermitRate` ADD COLUMN `extraDayAmount` DOUBLE NULL;

CREATE TABLE `PermitImage` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `permitId` INTEGER NOT NULL,
    `kind` VARCHAR(191) NOT NULL DEFAULT 'document',
    `src` VARCHAR(191) NOT NULL,
    `alt` VARCHAR(191) NULL,
    `caption` TEXT NULL,
    `credit` VARCHAR(191) NULL,
    `displayOrder` INTEGER NOT NULL DEFAULT 0,

    INDEX `PermitImage_permitId_kind_displayOrder_idx`(`permitId`, `kind`, `displayOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `PermitImage`
    ADD CONSTRAINT `PermitImage_permitId_fkey`
    FOREIGN KEY (`permitId`) REFERENCES `Permit`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE `PermitLocation` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `permitId` INTEGER NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `arrangedBy` VARCHAR(191) NULL,
    `imageSrc` VARCHAR(191) NULL,
    `imageAlt` VARCHAR(191) NULL,
    `mapsUrl` VARCHAR(191) NULL,
    `hours` VARCHAR(191) NULL,
    `paymentNote` VARCHAR(191) NULL,
    `note` TEXT NULL,
    `displayOrder` INTEGER NOT NULL DEFAULT 0,

    INDEX `PermitLocation_permitId_displayOrder_idx`(`permitId`, `displayOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `PermitLocation`
    ADD CONSTRAINT `PermitLocation_permitId_fkey`
    FOREIGN KEY (`permitId`) REFERENCES `Permit`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE `PermitFeedback` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `permitId` INTEGER NOT NULL,
    `userId` VARCHAR(191) NULL,
    `type` VARCHAR(191) NOT NULL,
    `note` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'new',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PermitFeedback_permitId_createdAt_idx`(`permitId`, `createdAt`),
    INDEX `PermitFeedback_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `PermitFeedback`
    ADD CONSTRAINT `PermitFeedback_permitId_fkey`
    FOREIGN KEY (`permitId`) REFERENCES `Permit`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `PermitFeedback`
    ADD CONSTRAINT `PermitFeedback_userId_fkey`
    FOREIGN KEY (`userId`) REFERENCES `User`(`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Preserve existing single permit images as the first document gallery item.
INSERT INTO `PermitImage` (`permitId`, `kind`, `src`, `alt`, `caption`, `credit`, `displayOrder`)
SELECT `id`, 'document', `imageSrc`, `imageAlt`, `imageCaption`, `imageCredit`, 0
FROM `Permit`
WHERE `imageSrc` IS NOT NULL AND `imageSrc` <> '';
