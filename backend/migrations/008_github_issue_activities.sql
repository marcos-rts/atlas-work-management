ALTER TABLE activities
  ADD COLUMN github_issue_id BIGINT UNSIGNED NULL,
  ADD COLUMN github_issue_linked_at DATETIME(3) NULL,
  ADD COLUMN github_issue_last_closed_at DATETIME(3) NULL,
  ADD UNIQUE KEY uq_activities_github_issue_id (github_issue_id);
