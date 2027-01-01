ALTER TABLE `TrekDetail`
  ADD COLUMN `startAltitudeM` INTEGER NULL,
  ADD COLUMN `endAltitudeM` INTEGER NULL,
  ADD COLUMN `highPointName` VARCHAR(191) NULL,
  ADD COLUMN `highPointM` INTEGER NULL,
  ADD COLUMN `destinationName` VARCHAR(191) NULL,
  ADD COLUMN `destinationM` INTEGER NULL,
  ADD COLUMN `routeType` VARCHAR(191) NULL,
  ADD COLUMN `maxSleepingM` INTEGER NULL,
  ADD COLUMN `guideRequired` BOOLEAN NULL,
  ADD COLUMN `difficultyNote` TEXT NULL,
  ADD COLUMN `status` VARCHAR(191) NOT NULL DEFAULT 'published',
  ADD COLUMN `verifiedAt` DATETIME(3) NULL,
  ADD COLUMN `seoTitle` VARCHAR(191) NULL,
  ADD COLUMN `seoDescription` TEXT NULL;

CREATE TABLE `TrekPhoto` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `poiId` INTEGER NOT NULL,
    `url` VARCHAR(191) NOT NULL,
    `alt` VARCHAR(191) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isCover` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `TrekPhoto_poiId_sortOrder_idx`(`poiId`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `TrekPhoto` ADD CONSTRAINT `TrekPhoto_poiId_fkey` FOREIGN KEY (`poiId`) REFERENCES `Poi`(`poiId`) ON DELETE CASCADE ON UPDATE CASCADE;
