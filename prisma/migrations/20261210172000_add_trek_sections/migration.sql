CREATE TABLE `TrekSection` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `poiId` INTEGER NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `data` JSON NOT NULL,
    `isDemo` BOOLEAN NOT NULL DEFAULT false,
    `verifiedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `TrekSection_poiId_key_key`(`poiId`, `key`),
    INDEX `TrekSection_poiId_idx`(`poiId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `TrekSection` ADD CONSTRAINT `TrekSection_poiId_fkey` FOREIGN KEY (`poiId`) REFERENCES `Poi`(`poiId`) ON DELETE CASCADE ON UPDATE CASCADE;
