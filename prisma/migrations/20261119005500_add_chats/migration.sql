-- AI chat history: one row per conversation, transcript stored as JSON.
CREATE TABLE IF NOT EXISTS `Chat` (
  `id` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `title` varchar(191) NOT NULL DEFAULT 'New chat',
  `messages` json NOT NULL,
  `planId` varchar(191) NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `Chat_userId_updatedAt_idx` (`userId`,`updatedAt`),
  CONSTRAINT `Chat_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A chat can only ever produce one plan.
ALTER TABLE `SavedPlan` ADD COLUMN `sourceChatId` VARCHAR(191) NULL;
CREATE INDEX `SavedPlan_userId_sourceChatId_idx` ON `SavedPlan`(`userId`, `sourceChatId`);
