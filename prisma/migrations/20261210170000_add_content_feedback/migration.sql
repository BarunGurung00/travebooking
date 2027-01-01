-- Anonymous page-usefulness feedback. Generic target so permits/guides can reuse it.
CREATE TABLE `ContentFeedback` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `targetType` VARCHAR(191) NOT NULL,
    `targetId` INTEGER NOT NULL,
    `helpful` BOOLEAN NOT NULL,
    `reasons` JSON NULL,
    `visitorId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ContentFeedback_targetType_targetId_visitorId_key`(`targetType`, `targetId`, `visitorId`),
    INDEX `ContentFeedback_targetType_targetId_idx`(`targetType`, `targetId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
