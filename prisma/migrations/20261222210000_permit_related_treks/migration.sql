-- Additive: optional curated related-trek slugs for the permit detail page.
ALTER TABLE `Permit` ADD COLUMN `relatedTrekSlugs` JSON NULL;
