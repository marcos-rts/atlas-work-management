USE atlas;

CREATE TABLE IF NOT EXISTS activity_events (
  id CHAR(36) PRIMARY KEY,
  activity_id CHAR(36) NOT NULL,
  actor_id CHAR(36) NULL,
  event_type VARCHAR(80) NOT NULL,
  summary VARCHAR(255) NOT NULL,
  details TEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_activity_events_activity (activity_id),
  INDEX idx_activity_events_created_at (created_at),
  INDEX idx_activity_events_actor (actor_id)
) ENGINE=InnoDB;
