-- Keep the generated plan on the chat so the results pane restores on any device.
ALTER TABLE `Chat` ADD COLUMN `itinerary` JSON NULL;
