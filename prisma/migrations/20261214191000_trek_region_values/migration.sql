-- Data: set the canonical region slug for the seeded treks (idempotent).
-- Uses poiId ranges so it also works on a fresh production database where
-- 20261214190000_trek_region added the column without values.
UPDATE `TrekDetail` SET `region` = 'everest' WHERE `poiId` BETWEEN 100001 AND 100005;
UPDATE `TrekDetail` SET `region` = 'annapurna' WHERE (`poiId` BETWEEN 100006 AND 100010) OR `poiId` IN (100012, 100013);
UPDATE `TrekDetail` SET `region` = 'mustang' WHERE `poiId` = 100011;
UPDATE `TrekDetail` SET `region` = 'langtang' WHERE `poiId` BETWEEN 100014 AND 100016;
UPDATE `TrekDetail` SET `region` = 'manaslu' WHERE `poiId` BETWEEN 100017 AND 100018;
UPDATE `TrekDetail` SET `region` = 'eastern-himalayas' WHERE `poiId` BETWEEN 100019 AND 100020;
