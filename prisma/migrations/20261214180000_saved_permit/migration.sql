-- CreateTable
CREATE TABLE `SavedPermit` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` VARCHAR(191) NOT NULL,
    `permitId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SavedPermit_userId_createdAt_idx`(`userId`, `createdAt`),
    INDEX `SavedPermit_permitId_idx`(`permitId`),
    UNIQUE INDEX `SavedPermit_userId_permitId_key`(`userId`, `permitId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `SavedPermit` ADD CONSTRAINT `SavedPermit_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SavedPermit` ADD CONSTRAINT `SavedPermit_permitId_fkey` FOREIGN KEY (`permitId`) REFERENCES `Permit`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
