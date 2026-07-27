USE atlas;

ALTER TABLE projects ADD COLUMN tags JSON NULL, ADD COLUMN shared_with JSON NULL;
ALTER TABLE activities ADD COLUMN shared_with JSON NULL;
