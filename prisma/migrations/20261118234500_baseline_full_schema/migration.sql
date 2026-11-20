-- Full baseline: represents the schema as it exists after a long period of
-- `prisma db push`. IF NOT EXISTS keeps it safe on databases that already match.

CREATE TABLE IF NOT EXISTS `User` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `emailVerified` datetime(3) DEFAULT NULL,
  `image` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `passwordHash` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'traveler',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `User_email_key` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Account` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `userId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `provider` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `providerAccountId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `refresh_token` text COLLATE utf8mb4_unicode_ci,
  `access_token` text COLLATE utf8mb4_unicode_ci,
  `expires_at` int DEFAULT NULL,
  `token_type` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `scope` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `id_token` text COLLATE utf8mb4_unicode_ci,
  `session_state` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Account_provider_providerAccountId_key` (`provider`,`providerAccountId`),
  KEY `Account_userId_idx` (`userId`),
  CONSTRAINT `Account_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Session` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sessionToken` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `userId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Session_sessionToken_key` (`sessionToken`),
  KEY `Session_userId_idx` (`userId`),
  CONSTRAINT `Session_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `VerificationToken` (
  `identifier` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `token` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires` datetime(3) NOT NULL,
  `id` int NOT NULL AUTO_INCREMENT,
  PRIMARY KEY (`id`),
  UNIQUE KEY `VerificationToken_token_key` (`token`),
  UNIQUE KEY `VerificationToken_identifier_token_key` (`identifier`,`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Geo` (
  `geoId` int NOT NULL AUTO_INCREMENT,
  `parentId` int DEFAULT NULL,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lat` double DEFAULT NULL,
  `lng` double DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`geoId`),
  UNIQUE KEY `Geo_parentId_slug_key` (`parentId`,`slug`),
  KEY `Geo_name_idx` (`name`),
  KEY `Geo_type_idx` (`type`),
  CONSTRAINT `Geo_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `Geo` (`geoId`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Poi` (
  `poiId` int NOT NULL AUTO_INCREMENT,
  `geoId` int NOT NULL,
  `category` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `price` double DEFAULT NULL,
  `rating` double DEFAULT NULL,
  `meta` json DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`poiId`),
  UNIQUE KEY `Poi_geoId_slug_key` (`geoId`,`slug`),
  KEY `Poi_geoId_category_idx` (`geoId`,`category`),
  KEY `Poi_name_idx` (`name`),
  CONSTRAINT `Poi_geoId_fkey` FOREIGN KEY (`geoId`) REFERENCES `Geo` (`geoId`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Review` (
  `reviewId` int NOT NULL AUTO_INCREMENT,
  `userId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `poiId` int NOT NULL,
  `rating` int NOT NULL,
  `text` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`reviewId`),
  UNIQUE KEY `Review_userId_poiId_key` (`userId`,`poiId`),
  KEY `Review_poiId_idx` (`poiId`),
  KEY `Review_userId_idx` (`userId`),
  CONSTRAINT `Review_poiId_fkey` FOREIGN KEY (`poiId`) REFERENCES `Poi` (`poiId`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `Review_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Permit` (
  `id` int NOT NULL AUTO_INCREMENT,
  `parentId` int DEFAULT NULL,
  `type` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `displayOrder` int NOT NULL DEFAULT '0',
  `aliases` json DEFAULT NULL,
  `quickSummary` json DEFAULT NULL,
  `costDetails` json DEFAULT NULL,
  `whereToGet` json DEFAULT NULL,
  `documents` json DEFAULT NULL,
  `validity` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `notes` text COLLATE utf8mb4_unicode_ci,
  `relatedSlugs` json DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `checkedAt` json DEFAULT NULL,
  `faqs` json DEFAULT NULL,
  `imageCaption` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `imageSrc` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `lastVerified` datetime(3) DEFAULT NULL,
  `longDescription` text COLLATE utf8mb4_unicode_ci,
  `whoDoesnt` json DEFAULT NULL,
  `whoNeeds` json DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Permit_parentId_slug_key` (`parentId`,`slug`),
  KEY `Permit_type_idx` (`type`),
  KEY `Permit_parentId_idx` (`parentId`),
  CONSTRAINT `Permit_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `Permit` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Wishlist` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `poiId` int NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `Wishlist_userId_poiId_key` (`userId`,`poiId`),
  KEY `Wishlist_userId_idx` (`userId`),
  KEY `Wishlist_poiId_idx` (`poiId`),
  CONSTRAINT `Wishlist_poiId_fkey` FOREIGN KEY (`poiId`) REFERENCES `Poi` (`poiId`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `Wishlist_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `TrekDetail` (
  `id` int NOT NULL AUTO_INCREMENT,
  `poiId` int NOT NULL,
  `durationDays` int NOT NULL,
  `difficulty` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `maxAltitudeM` int NOT NULL,
  `distanceKm` double DEFAULT NULL,
  `startPoint` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `endPoint` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `bestSeasons` json NOT NULL,
  `accommodationType` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `routeSummary` text COLLATE utf8mb4_unicode_ci,
  `itinerary` json DEFAULT NULL,
  `requiredPermitSlugs` json DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `coverImage` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `itinerarySource` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `itineraryGeneratedAt` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrekDetail_poiId_key` (`poiId`),
  KEY `TrekDetail_difficulty_idx` (`difficulty`),
  KEY `TrekDetail_durationDays_idx` (`durationDays`),
  KEY `TrekDetail_maxAltitudeM_idx` (`maxAltitudeM`),
  CONSTRAINT `TrekDetail_poiId_fkey` FOREIGN KEY (`poiId`) REFERENCES `Poi` (`poiId`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `SavedPlan` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `userId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'My Nepal Trip',
  `itinerary` json NOT NULL,
  `contextSummary` text COLLATE utf8mb4_unicode_ci,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `startDate` datetime DEFAULT NULL,
  `destination` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `coverImage` mediumtext COLLATE utf8mb4_unicode_ci,
  `sourceTrekPoiId` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `SavedPlan_userId_fkey` (`userId`),
  KEY `SavedPlan_userId_sourceTrekPoiId_idx` (`userId`,`sourceTrekPoiId`),
  CONSTRAINT `SavedPlan_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
