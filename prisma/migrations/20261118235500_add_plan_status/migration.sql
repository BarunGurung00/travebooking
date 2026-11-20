-- Distinguishes auto-saved drafts from plans the user actually saved.
ALTER TABLE `SavedPlan` ADD COLUMN `status` VARCHAR(20) NOT NULL DEFAULT 'saved';
CREATE INDEX `SavedPlan_userId_status_idx` ON `SavedPlan`(`userId`, `status`);
