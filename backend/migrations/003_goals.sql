USE atlas;

CREATE TABLE IF NOT EXISTS goals (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT NULL,
  unit VARCHAR(80) NOT NULL DEFAULT 'unidade',
  target_value DECIMAL(12,2) NOT NULL,
  current_value DECIMAL(12,2) NOT NULL DEFAULT 0,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  status ENUM('planejada', 'em_andamento', 'concluida', 'atrasada', 'cancelada') NOT NULL DEFAULT 'planejada',
  owner_id CHAR(36) NULL,
  project_id CHAR(36) NULL,
  activity_id CHAR(36) NULL,
  notes TEXT NULL,
  created_by CHAR(36) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_goals_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_goals_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
  CONSTRAINT fk_goals_activity FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE SET NULL,
  CONSTRAINT fk_goals_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_goals_period (period_start, period_end),
  INDEX idx_goals_status (status),
  INDEX idx_goals_owner (owner_id),
  INDEX idx_goals_project (project_id),
  INDEX idx_goals_activity (activity_id)
) ENGINE=InnoDB;
