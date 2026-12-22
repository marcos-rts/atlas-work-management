type SessionRow = {
  id: string;
  user_id: string;
  expires_at: Date;
  revoked_at: Date | null;
  created_at: Date;
};

type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  full_name: string | null;
  avatar_url: string | null;
  area: string | null;
  phone: string | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
};

type ProjectRow = {
  id: string;
  name: string;
  description: string | null;
  project_type: string | null;
  parent_id: string | null;
  owner_id: string | null;
  status: string;
  start_date: string | null;
  end_date_planned: string | null;
  end_date_actual: string | null;
  has_github: boolean;
  github_repo_url: string | null;
  github_collaborators: string[];
  tags: string[];
  shared_with: string[];
  notes: string | null;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
};

type RequesterRow = {
  id: string;
  name: string;
  email: string | null;
  area: string | null;
  phone: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
};

type ActivityRow = {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  activity_type: string | null;
  status: string;
  external_id: string | null;
  demand_code: string | null;
  start_at: string | null;
  due_at: string | null;
  completed_at: string | null;
  estimated_hours: number | null;
  spent_hours: number;
  priority: string;
  urgency: string;
  impact: string;
  priority_score: number;
  project_id: string | null;
  requester_id: string | null;
  assignee_id: string | null;
  has_github: boolean;
  github_repo_url: string | null;
  github_collaborators: string[];
  github_issue_number: string | null;
  github_issue_url: string | null;
  github_issue_id?: number;
  github_issue_linked_at?: Date;
  github_issue_last_closed_at?: Date | null;
  github_pr_number: string | null;
  github_pr_url: string | null;
  tags: string[];
  shared_with: string[];
  notes: string | null;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
};

type DbState = {
  users: Map<string, UserRow>;
  profiles: Map<
    string,
    {
      id: string;
      full_name: string | null;
      avatar_url: string | null;
      area: string | null;
      phone: string | null;
      created_at: Date;
      updated_at: Date;
    }
  >;
  roles: Array<{ user_id: string; role: string }>;
  sessions: Map<string, SessionRow>;
  passwordResets: Map<
    string,
    { id: string; user_id: string; token_hash: string; expires_at: Date; used_at: Date | null }
  >;
  projects: Map<string, ProjectRow>;
  requesters: Map<string, RequesterRow>;
  activities: Map<string, ActivityRow>;
  comments: Map<
    string,
    Array<{
      id: string;
      activity_id: string;
      author_id: string | null;
      content: string;
      created_at: Date;
      updated_at: Date;
    }>
  >;
  activityEvents: Map<
    string,
    Array<{
      id: string;
      activity_id: string;
      actor_id: string | null;
      event_type: string;
      summary: string;
      details: string | null;
      created_at: Date;
    }>
  >;
};

function now() {
  return new Date();
}

function cloneState(state: DbState): DbState {
  return structuredClone(state);
}

function normalizeDateOnly(value: unknown) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "string") return value.slice(0, 10);
  return String(value).slice(0, 10);
}

function normalizeDateTime(value: unknown) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toISOString();
  }
  return String(value);
}

function asStringArray(value: unknown) {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === "string")
        : [];
    } catch {
      return [];
    }
  }
  return [];
}

function isVisibleTo(row: { created_by: string | null; shared_with: string[] }, values: unknown[]) {
  const userId = String(values[0] ?? "");
  const email = String(values[2] ?? "");
  return (
    row.created_by === userId || row.shared_with.includes(userId) || row.shared_with.includes(email)
  );
}

function priorityScore(priority: string, urgency: string, impact: string) {
  const mapping: Record<string, number> = {
    baixa: 1,
    media: 2,
    alta: 3,
    critica: 4,
    baixo: 1,
    medio: 2,
    alto: 3,
    critico: 4,
  };

  return (mapping[priority] ?? 0) + (mapping[urgency] ?? 0) + (mapping[impact] ?? 0);
}

function resultHeader(affectedRows = 1, insertId = 0) {
  return [{ affectedRows, insertId }, []] as const;
}

function rowsResult<T>(rows: T[]) {
  return [rows, []] as const;
}

export class InMemoryMysqlPool {
  readonly githubTokens = new Map<string, string>();
  private state: DbState = {
    users: new Map(),
    profiles: new Map(),
    roles: [],
    sessions: new Map(),
    passwordResets: new Map(),
    projects: new Map(),
    requesters: new Map(),
    activities: new Map(),
    comments: new Map(),
    activityEvents: new Map(),
  };

  private snapshot: DbState | null = null;

  async query(sql: string, values: unknown[] = []) {
    return this.run(sql, values);
  }

  async execute(sql: string, values: unknown[] = []) {
    return this.run(sql, values);
  }

  async getConnection() {
    return {
      beginTransaction: async () => {
        this.snapshot = cloneState(this.state);
      },
      commit: async () => {
        this.snapshot = null;
      },
      rollback: async () => {
        if (this.snapshot) {
          this.state = this.snapshot;
          this.snapshot = null;
        }
      },
      release: () => {},
      query: async (sql: string, values: unknown[] = []) => this.run(sql, values),
      execute: async (sql: string, values: unknown[] = []) => this.run(sql, values),
    };
  }

  private run(sql: string, values: unknown[]) {
    const normalized = sql.replace(/\s+/g, " ").trim();

    if (normalized === "SELECT 1") {
      return rowsResult([{ 1: 1 }]);
    }

    if (normalized.includes("FROM user_github_connections WHERE user_id = ?")) {
      const token = this.githubTokens.get(String(values[0]));
      return rowsResult(token ? [{ github_login: "tester", access_token_encrypted: token }] : []);
    }

    if (normalized.startsWith("SELECT is_active FROM users WHERE id = ?")) {
      const user = this.state.users.get(String(values[0] ?? ""));
      return rowsResult(user ? [{ is_active: user.is_active }] : []);
    }

    if (
      normalized.startsWith(
        "UPDATE password_resets SET used_at = CURRENT_TIMESTAMP(3) WHERE user_id = ?",
      )
    ) {
      const userId = String(values[0] ?? "");
      for (const reset of this.state.passwordResets.values()) {
        if (reset.user_id === userId && !reset.used_at) reset.used_at = now();
      }
      return resultHeader();
    }

    if (normalized.startsWith("SELECT 1 AS allowed FROM activities WHERE id = ?")) {
      const activity = this.state.activities.get(String(values[0] ?? ""));
      if (!activity) return rowsResult([]);
      const canManageAll = normalized.includes("LIMIT 1") && !normalized.includes("AND (");
      const allowed = canManageAll || isVisibleTo(activity, values.slice(1, 4));
      return rowsResult(allowed ? [{ allowed: 1 }] : []);
    }

    if (
      normalized.startsWith(
        "SELECT id, email, password_hash, full_name, avatar_url, area, phone FROM users WHERE email = ? LIMIT 1",
      )
    ) {
      const email = String(values[0] ?? "").toLowerCase();
      const user = Array.from(this.state.users.values()).find((row) => row.email === email);
      return rowsResult(user ? [user] : []);
    }

    if (
      normalized.startsWith(
        "SELECT id, email, full_name, avatar_url, area, phone FROM users WHERE id = ? LIMIT 1",
      )
    ) {
      const user = this.state.users.get(String(values[0] ?? "")) ?? null;
      return rowsResult(
        user
          ? [
              {
                id: user.id,
                email: user.email,
                full_name: user.full_name,
                avatar_url: user.avatar_url,
                area: user.area,
                phone: user.phone,
              },
            ]
          : [],
      );
    }

    if (normalized.startsWith("SELECT role FROM user_roles WHERE user_id = ? ORDER BY role ASC")) {
      const userId = String(values[0] ?? "");
      const rows = this.state.roles
        .filter((row) => row.user_id === userId)
        .sort((a, b) => a.role.localeCompare(b.role));
      return rowsResult(rows.map((row) => ({ role: row.role })));
    }

    if (
      normalized.startsWith(
        "SELECT id, user_id, expires_at, revoked_at FROM sessions WHERE id = ? LIMIT 1",
      )
    ) {
      const session = this.state.sessions.get(String(values[0] ?? "")) ?? null;
      return rowsResult(session ? [session] : []);
    }

    if (
      normalized.startsWith(
        "SELECT id, user_id, token_hash, expires_at, used_at FROM password_resets WHERE token_hash = ? LIMIT 1",
      )
    ) {
      const tokenHash = String(values[0] ?? "");
      const reset =
        Array.from(this.state.passwordResets.values()).find(
          (row) => row.token_hash === tokenHash,
        ) ?? null;
      return rowsResult(reset ? [reset] : []);
    }

    if (
      normalized.startsWith(
        "SELECT c.id, c.activity_id, c.author_id, c.content, c.created_at, c.updated_at, u.full_name AS author_name, u.email AS author_email",
      )
    ) {
      const activityId = String(values[0] ?? "");
      const rows = this.state.comments.get(activityId) ?? [];
      const withAuthors = rows.map((row) => ({
        id: row.id,
        activity_id: row.activity_id,
        author_id: row.author_id,
        content: row.content,
        created_at: row.created_at,
        updated_at: row.updated_at,
        author_name: this.state.users.get(row.author_id ?? "")?.full_name ?? null,
        author_email: this.state.users.get(row.author_id ?? "")?.email ?? null,
      }));
      return rowsResult(withAuthors);
    }

    if (
      normalized.startsWith(
        "SELECT e.id, e.activity_id, e.actor_id, e.event_type, e.summary, e.details, e.created_at, u.full_name AS actor_name, u.email AS actor_email",
      )
    ) {
      const activityId = String(values[0] ?? "");
      const rows = (this.state.activityEvents.get(activityId) ?? [])
        .slice()
        .sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
      const withActors = rows.map((row) => ({
        id: row.id,
        activity_id: row.activity_id,
        actor_id: row.actor_id,
        event_type: row.event_type,
        summary: row.summary,
        details: row.details,
        created_at: row.created_at,
        actor_name: row.actor_id ? (this.state.users.get(row.actor_id)?.full_name ?? null) : null,
        actor_email: row.actor_id ? (this.state.users.get(row.actor_id)?.email ?? null) : null,
      }));
      return rowsResult(withActors);
    }

    if (
      normalized.startsWith(
        "INSERT INTO users (id, email, password_hash, full_name) VALUES (?, ?, ?, ?)",
      )
    ) {
      const [id, email, passwordHash, fullName] = values as [string, string, string, string];
      const timestamp = now();
      this.state.users.set(id, {
        id,
        email: email.toLowerCase(),
        password_hash: passwordHash,
        full_name: fullName,
        avatar_url: null,
        area: null,
        phone: null,
        is_active: true,
        created_at: timestamp,
        updated_at: timestamp,
      });
      return resultHeader();
    }

    if (normalized.startsWith("INSERT INTO profiles (id, full_name) VALUES (?, ?)")) {
      const [id, fullName] = values as [string, string];
      const timestamp = now();
      this.state.profiles.set(id, {
        id,
        full_name: fullName,
        avatar_url: null,
        area: null,
        phone: null,
        created_at: timestamp,
        updated_at: timestamp,
      });
      return resultHeader();
    }

    if (normalized.startsWith("INSERT INTO user_roles (user_id, role) VALUES (?, ?)")) {
      const [userId, role] = values as [string, "admin" | "gestor" | "usuario"];
      this.state.roles.push({ user_id: userId, role });
      return resultHeader();
    }

    if (normalized.startsWith("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)")) {
      const [id, userId, expiresAt] = values as [string, string, Date];
      this.state.sessions.set(id, {
        id,
        user_id: userId,
        expires_at: expiresAt,
        revoked_at: null,
        created_at: now(),
      });
      return resultHeader();
    }

    if (
      normalized.startsWith(
        "INSERT INTO password_resets (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)",
      )
    ) {
      const [id, userId, tokenHash, expiresAt] = values as [string, string, string, Date];
      this.state.passwordResets.set(id, {
        id,
        user_id: userId,
        token_hash: tokenHash,
        expires_at: expiresAt,
        used_at: null,
      });
      return resultHeader();
    }

    if (
      normalized.startsWith(
        "INSERT INTO comments (id, activity_id, author_id, content) VALUES (?, ?, ?, ?)",
      )
    ) {
      const [id, activityId, authorId, content] = values as [string, string, string | null, string];
      const list = this.state.comments.get(activityId) ?? [];
      const row = {
        id,
        activity_id: activityId,
        author_id: authorId,
        content,
        created_at: now(),
        updated_at: now(),
      };
      list.push(row);
      this.state.comments.set(activityId, list);
      return resultHeader();
    }

    if (
      normalized.startsWith(
        "INSERT INTO activity_events (id, activity_id, actor_id, event_type, summary, details) VALUES (?, ?, ?, ?, ?, ?)",
      )
    ) {
      const [id, activityId, actorId, eventType, summary, details] = values as [
        string,
        string,
        string | null,
        string,
        string,
        string | null,
      ];
      const list = this.state.activityEvents.get(activityId) ?? [];
      list.push({
        id,
        activity_id: activityId,
        actor_id: actorId,
        event_type: eventType,
        summary,
        details,
        created_at: now(),
      });
      this.state.activityEvents.set(activityId, list);
      return resultHeader();
    }

    if (
      normalized.startsWith(
        "UPDATE sessions SET revoked_at = CURRENT_TIMESTAMP(3) WHERE user_id = ? AND revoked_at IS NULL",
      )
    ) {
      const userId = String(values[0] ?? "");
      let affected = 0;
      for (const session of this.state.sessions.values()) {
        if (session.user_id === userId && !session.revoked_at) {
          session.revoked_at = now();
          affected += 1;
        }
      }
      return resultHeader(affected);
    }

    if (
      normalized.startsWith(
        "UPDATE sessions SET revoked_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND revoked_at IS NULL",
      )
    ) {
      const id = String(values[0] ?? "");
      const session = this.state.sessions.get(id);
      if (!session || session.revoked_at) return resultHeader(0);
      session.revoked_at = now();
      return resultHeader(1);
    }

    if (
      normalized.startsWith(
        "UPDATE password_resets SET used_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND used_at IS NULL",
      )
    ) {
      const id = String(values[0] ?? "");
      const reset = this.state.passwordResets.get(id);
      if (!reset || reset.used_at) return resultHeader(0);
      reset.used_at = now();
      return resultHeader(1);
    }

    if (normalized.startsWith("UPDATE users SET password_hash = ? WHERE id = ?")) {
      const [passwordHash, id] = values as [string, string];
      const user = this.state.users.get(id);
      if (!user) return resultHeader(0);
      user.password_hash = passwordHash;
      user.updated_at = now();
      return resultHeader(1);
    }

    if (normalized.startsWith("SELECT * FROM projects")) {
      const hasStatus = normalized.includes("AND status = ?");
      const scopeLength = normalized.includes("created_by = ?") ? 3 : 0;
      const status = hasStatus ? String(values[scopeLength]) : undefined;
      const hasId = /\bid = \?/.test(normalized);
      const id = hasId ? values[scopeLength + Number(hasStatus)] : undefined;
      const limitIndex = scopeLength + Number(hasStatus) + Number(hasId);
      const limit = Number(values[limitIndex] ?? 25);
      const offset = Number(values[limitIndex + 1] ?? 0);
      const rows = Array.from(this.state.projects.values())
        .filter(
          (row) =>
            (!scopeLength || isVisibleTo(row, values)) &&
            (!status || row.status === status) &&
            (!hasId || row.id === id),
        )
        .sort((a, b) => b.created_at.getTime() - a.created_at.getTime())
        .slice(offset, offset + limit)
        .map((row) => ({ ...row }));
      return rowsResult(rows);
    }

    if (normalized.startsWith("SELECT COUNT(*) AS total FROM projects")) {
      const scopeLength = normalized.includes("created_by = ?") ? 3 : 0;
      const status = /\bstatus = \?/.test(normalized) ? String(values[scopeLength]) : undefined;
      const hasId = /\bid = \?/.test(normalized);
      const id = hasId ? values[scopeLength + Number(Boolean(status))] : undefined;
      const total = Array.from(this.state.projects.values()).filter(
        (row) =>
          (!scopeLength || isVisibleTo(row, values)) &&
          (!status || row.status === status) &&
          (!hasId || row.id === id),
      ).length;
      return rowsResult([{ total }]);
    }

    if (normalized.startsWith("INSERT INTO projects (")) {
      const [
        id,
        name,
        description,
        projectType,
        parentId,
        ownerId,
        status,
        startDate,
        endDatePlanned,
        endDateActual,
        hasGithub,
        githubRepoUrl,
        githubCollaborators,
        tags,
        sharedWith,
        notes,
        createdBy,
      ] = values as [
        string,
        string,
        string | null,
        string | null,
        string | null,
        string | null,
        string,
        unknown,
        unknown,
        unknown,
        unknown,
        string | null,
        unknown,
        unknown,
        unknown,
        string | null,
        string | null,
      ];
      const timestamp = now();
      this.state.projects.set(id, {
        id,
        name,
        description,
        project_type: projectType,
        parent_id: parentId,
        owner_id: ownerId,
        status,
        start_date: normalizeDateOnly(startDate),
        end_date_planned: normalizeDateOnly(endDatePlanned),
        end_date_actual: normalizeDateOnly(endDateActual),
        has_github: Boolean(hasGithub),
        github_repo_url: githubRepoUrl,
        github_collaborators: asStringArray(githubCollaborators),
        tags: asStringArray(tags),
        shared_with: asStringArray(sharedWith),
        notes,
        created_by: createdBy,
        created_at: timestamp,
        updated_at: timestamp,
      });
      return resultHeader();
    }

    if (normalized.startsWith("UPDATE projects SET")) {
      const [
        name,
        description,
        projectType,
        parentId,
        ownerId,
        status,
        startDate,
        endDatePlanned,
        endDateActual,
        hasGithub,
        githubRepoUrl,
        githubCollaborators,
        tags,
        sharedWith,
        notes,
        id,
        userId,
        canManageAll,
      ] = values as [
        string,
        string | null,
        string | null,
        string | null,
        string | null,
        string,
        unknown,
        unknown,
        unknown,
        unknown,
        string | null,
        unknown,
        string | null,
        string,
        string,
        number | boolean,
      ];
      const row = this.state.projects.get(id);
      if (!row || (row.created_by !== userId && !canManageAll)) return resultHeader(0);
      Object.assign(row, {
        name,
        description,
        project_type: projectType,
        parent_id: parentId,
        owner_id: ownerId,
        status,
        start_date: normalizeDateOnly(startDate),
        end_date_planned: normalizeDateOnly(endDatePlanned),
        end_date_actual: normalizeDateOnly(endDateActual),
        has_github: Boolean(hasGithub),
        github_repo_url: githubRepoUrl,
        github_collaborators: asStringArray(githubCollaborators),
        tags: asStringArray(tags),
        shared_with: asStringArray(sharedWith),
        notes,
        updated_at: now(),
      });
      return resultHeader(1);
    }

    if (normalized.startsWith("DELETE FROM projects WHERE id = ?")) {
      const id = String(values[0] ?? "");
      const row = this.state.projects.get(id);
      if (!row || (row.created_by !== String(values[1] ?? "") && !values[2]))
        return resultHeader(0);
      return resultHeader(this.state.projects.delete(id) ? 1 : 0);
    }

    if (normalized.startsWith("SELECT * FROM requesters")) {
      const hasSearch = normalized.includes("name LIKE ?");
      const hasOwner = normalized.includes("created_by = ?");
      const searchIndex = Number(hasOwner);
      const search = hasSearch
        ? String(values[searchIndex] ?? "")
            .replace(/%/g, "")
            .toLowerCase()
        : undefined;
      const ownerId = hasOwner ? String(values[0] ?? "") : undefined;
      const limitIndex = Number(hasOwner) + Number(hasSearch);
      const limit = Number(values[limitIndex] ?? 25);
      const offset = Number(values[limitIndex + 1] ?? 0);
      const rows = Array.from(this.state.requesters.values())
        .filter((row) => (ownerId ? row.created_by === ownerId : true))
        .filter((row) => (search ? row.name.toLowerCase().includes(search) : true))
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(offset, offset + limit)
        .map((row) => ({ ...row }));
      return rowsResult(rows);
    }

    if (normalized.startsWith("SELECT COUNT(*) AS total FROM requesters")) {
      const hasOwner = normalized.includes("created_by = ?");
      const hasSearch = normalized.includes("name LIKE ?");
      const ownerId = hasOwner ? String(values[0] ?? "") : undefined;
      const search = hasSearch
        ? String(values[Number(hasOwner)] ?? "")
            .replace(/%/g, "")
            .toLowerCase()
        : undefined;
      const total = Array.from(this.state.requesters.values()).filter(
        (row) =>
          (ownerId ? row.created_by === ownerId : true) &&
          (search ? row.name.toLowerCase().includes(search) : true),
      ).length;
      return rowsResult([{ total }]);
    }

    if (
      normalized.startsWith(
        "INSERT INTO requesters (id, name, email, area, phone, notes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)",
      )
    ) {
      const [id, name, email, area, phone, notes, createdBy] = values as [
        string,
        string,
        string | null,
        string | null,
        string | null,
        string | null,
        string | null,
      ];
      const timestamp = now();
      this.state.requesters.set(id, {
        id,
        name,
        email,
        area,
        phone,
        notes,
        created_by: createdBy,
        created_at: timestamp,
        updated_at: timestamp,
      });
      return resultHeader();
    }

    if (
      normalized.startsWith(
        "UPDATE requesters SET name = ?, email = ?, area = ?, phone = ?, notes = ? WHERE id = ?",
      )
    ) {
      const [name, email, area, phone, notes, id, userId, canManageAll] = values as [
        string,
        string | null,
        string | null,
        string | null,
        string | null,
        string,
        string,
        number | boolean,
      ];
      const row = this.state.requesters.get(id);
      if (!row || (row.created_by !== userId && !canManageAll)) return resultHeader(0);
      Object.assign(row, { name, email, area, phone, notes, updated_at: now() });
      return resultHeader(1);
    }

    if (normalized.startsWith("DELETE FROM requesters WHERE id = ?")) {
      const id = String(values[0] ?? "");
      const row = this.state.requesters.get(id);
      const canManageAll = Boolean(values[2]);
      if (!row || (row.created_by !== String(values[1] ?? "") && !canManageAll)) {
        return resultHeader(0);
      }
      return resultHeader(this.state.requesters.delete(id) ? 1 : 0);
    }

    if (
      normalized.startsWith(
        "SELECT has_github, github_repo_url, github_collaborators FROM projects WHERE id = ? LIMIT 1",
      )
    ) {
      const project = this.state.projects.get(String(values[0] ?? "")) ?? null;
      return rowsResult(
        project
          ? [
              {
                has_github: project.has_github ? 1 : 0,
                github_repo_url: project.github_repo_url,
                github_collaborators: project.github_collaborators,
              },
            ]
          : [],
      );
    }

    if (
      normalized.startsWith("SELECT id, github_issue_id FROM activities WHERE github_issue_id IN")
    ) {
      const ids = values[0] as number[];
      return rowsResult(
        Array.from(this.state.activities.values()).filter(
          (row) =>
            ids.includes(row.github_issue_id ?? 0) &&
            (!normalized.includes("created_by = ?") || isVisibleTo(row, values.slice(1))),
        ),
      );
    }

    if (
      normalized.startsWith(
        "SELECT github_issue_id, github_issue_url FROM activities WHERE github_issue_id > ?",
      )
    ) {
      const [cursor, limit] = values.map(Number);
      return rowsResult(
        Array.from(this.state.activities.values())
          .filter((row) => (row.github_issue_id ?? 0) > cursor && row.github_issue_url)
          .sort((left, right) => left.github_issue_id! - right.github_issue_id!)
          .slice(0, limit),
      );
    }

    if (
      normalized.startsWith("SELECT id FROM activities WHERE github_issue_id = ?") ||
      normalized.startsWith("SELECT id, status, github_issue_linked_at")
    ) {
      const activity = Array.from(this.state.activities.values()).find(
        (row) => row.github_issue_id === values[0],
      );
      return rowsResult(activity ? [activity] : []);
    }

    if (normalized.startsWith("SELECT id FROM activities WHERE github_issue_id IS NULL")) {
      const activities = Array.from(this.state.activities.values()).filter(
        (row) =>
          !row.github_issue_id &&
          row.github_issue_url?.trim().replace(/\/+$/, "").toLowerCase() === values[0],
      );
      const activity = activities.find((row) => row.id === values[1]) ?? activities[0];
      return rowsResult(activity ? [activity] : []);
    }

    if (
      normalized.startsWith("SELECT status FROM activities WHERE id = ?") ||
      normalized.startsWith("SELECT github_issue_id, github_issue_url FROM activities")
    ) {
      const activity = this.state.activities.get(String(values[0]));
      return rowsResult(
        activity && (activity.created_by === values[1] || values[2]) ? [activity] : [],
      );
    }

    if (normalized.startsWith("UPDATE activities SET github_issue_id = ?")) {
      const [issueId, linkedAt, closedAt, number, url, repo, id] = values as [
        number,
        Date,
        Date | null,
        string,
        string,
        string,
        string,
      ];
      const activity = this.state.activities.get(id);
      if (!activity) return resultHeader(0);
      if (
        Array.from(this.state.activities.values()).some(
          (row) => row.id !== id && row.github_issue_id === issueId,
        )
      ) {
        throw Object.assign(new Error("Duplicate GitHub Issue"), { code: "ER_DUP_ENTRY" });
      }
      this.state.activities.set(id, {
        ...activity,
        github_issue_id: issueId,
        github_issue_linked_at: linkedAt,
        github_issue_last_closed_at: closedAt,
        github_issue_number: number,
        github_issue_url: url,
        github_repo_url: activity.github_repo_url || repo,
        has_github: true,
      });
      return resultHeader();
    }

    if (normalized.startsWith("UPDATE activities SET github_issue_last_closed_at = ?")) {
      const activity = this.state.activities.get(String(values[1]));
      if (!activity) return resultHeader(0);
      activity.github_issue_last_closed_at = values[0] as Date;
      return resultHeader();
    }

    if (normalized.startsWith("UPDATE activities SET status = 'concluida'")) {
      const activity = this.state.activities.get(String(values[1]));
      if (!activity) return resultHeader(0);
      activity.status = "concluida";
      activity.completed_at = normalizeDateTime(values[0]);
      return resultHeader();
    }

    if (
      normalized.startsWith("SELECT * FROM activities") ||
      normalized.startsWith("SELECT COUNT(*) AS total FROM activities")
    ) {
      const count = normalized.startsWith("SELECT COUNT");
      const shared = normalized.includes("JSON_CONTAINS");
      const owned = normalized.includes("created_by = ?");
      const clauses = normalized.includes("WHERE")
        ? normalized.split(" WHERE ")[1].split(" ORDER BY ")[0].split(" AND ").slice(Number(owned))
        : [];
      const filters: Array<{ key: string; value: string }> = [];
      let index = shared ? 3 : Number(owned);
      for (const clause of clauses) {
        if (clause === "status = ?")
          filters.push({ key: "status", value: String(values[index++]) });
        else if (clause === "priority = ?")
          filters.push({ key: "priority", value: String(values[index++]) });
        else if (clause === "project_id = ?")
          filters.push({ key: "project_id", value: String(values[index++]) });
        else if (clause === "requester_id = ?")
          filters.push({ key: "requester_id", value: String(values[index++]) });
        else if (clause === "name LIKE ?")
          filters.push({
            key: "search",
            value: String(values[index++]).replace(/%/g, "").toLowerCase(),
          });
        else if (clause === "start_at >= ?")
          filters.push({ key: "start_from", value: String(values[index++]) });
        else if (clause === "start_at < DATE_ADD(?, INTERVAL 1 DAY)")
          filters.push({ key: "start_to", value: String(values[index++]) });
        else if (clause === "due_at >= ?")
          filters.push({ key: "due_from", value: String(values[index++]) });
        else if (clause === "due_at < DATE_ADD(?, INTERVAL 1 DAY)")
          filters.push({ key: "due_to", value: String(values[index++]) });
      }
      const limit = Number(values[index] ?? 25);
      const offset = Number(values[index + 1] ?? 0);
      const matching = Array.from(this.state.activities.values()).filter(
        (row) =>
          (!owned || (shared ? isVisibleTo(row, values) : row.created_by === values[0])) &&
          filters.every((filter) => {
            if (filter.key === "status") return row.status === filter.value;
            if (filter.key === "priority") return row.priority === filter.value;
            if (filter.key === "project_id") return row.project_id === filter.value;
            if (filter.key === "requester_id") return row.requester_id === filter.value;
            if (filter.key === "search") return row.name.toLowerCase().includes(filter.value);
            const date = row[filter.key.startsWith("start") ? "start_at" : "due_at"];
            if (!date) return false;
            const timestamp = new Date(date).getTime();
            if (filter.key.endsWith("from")) return timestamp >= new Date(filter.value).getTime();
            return timestamp < new Date(filter.value).getTime() + 86400000;
          }),
      );
      if (count) return rowsResult([{ total: matching.length }]);
      const rows = matching
        .sort(
          (a, b) =>
            b.priority_score - a.priority_score || b.created_at.getTime() - a.created_at.getTime(),
        )
        .slice(offset, offset + limit)
        .map((row) => ({ ...row }));
      return rowsResult(rows);
    }

    if (normalized.startsWith("INSERT INTO activities (")) {
      const insert = /^INSERT INTO activities \(([^)]+)\) VALUES \(([^)]+)\)$/.exec(normalized);
      if (!insert) throw new Error(`Unsupported activity INSERT: ${normalized}`);

      const columnCount = insert[1].split(",").length;
      const placeholderCount = (insert[2].match(/\?/g) ?? []).length;
      if (columnCount !== placeholderCount || placeholderCount !== values.length) {
        throw new Error(
          `Activity INSERT has ${columnCount} columns, ${placeholderCount} placeholders and ${values.length} parameters`,
        );
      }

      const [
        id,
        name,
        description,
        category,
        activityType,
        status,
        externalId,
        demandCode,
        startAt,
        dueAt,
        completedAt,
        estimatedHours,
        spentHours,
        priority,
        urgency,
        impact,
        projectId,
        requesterId,
        assigneeId,
        hasGithub,
        githubRepoUrl,
        githubCollaborators,
        githubIssueNumber,
        githubIssueUrl,
        githubPrNumber,
        githubPrUrl,
        tags,
        sharedWith,
        notes,
        createdBy,
      ] = values as [
        string,
        string,
        string | null,
        string | null,
        string | null,
        string,
        string | null,
        string | null,
        unknown,
        unknown,
        unknown,
        number | null,
        number,
        string,
        string,
        string,
        string | null,
        string | null,
        string | null,
        number | boolean,
        string | null,
        unknown,
        unknown,
        string | null,
        string | null,
        string | null,
        string | null,
        unknown,
        string | null,
        string | null,
      ];
      const timestamp = now();
      const row: ActivityRow = {
        id,
        name,
        description,
        category,
        activity_type: activityType,
        status,
        external_id: externalId,
        demand_code: demandCode,
        start_at: normalizeDateTime(startAt),
        due_at: normalizeDateTime(dueAt),
        completed_at: normalizeDateTime(completedAt),
        estimated_hours:
          typeof estimatedHours === "number"
            ? estimatedHours
            : estimatedHours === null
              ? null
              : Number(estimatedHours),
        spent_hours: Number(spentHours),
        priority,
        urgency,
        impact,
        priority_score: priorityScore(priority, urgency, impact),
        project_id: projectId,
        requester_id: requesterId,
        assignee_id: assigneeId,
        has_github: Boolean(hasGithub),
        github_repo_url: githubRepoUrl,
        github_collaborators: asStringArray(githubCollaborators),
        github_issue_number: githubIssueNumber,
        github_issue_url: githubIssueUrl,
        github_pr_number: githubPrNumber,
        github_pr_url: githubPrUrl,
        tags: asStringArray(tags),
        shared_with: asStringArray(sharedWith),
        notes,
        created_by: createdBy,
        created_at: timestamp,
        updated_at: timestamp,
      };
      this.state.activities.set(id, row);
      return resultHeader();
    }

    if (normalized.startsWith("UPDATE activities SET")) {
      const [
        name,
        description,
        category,
        activityType,
        status,
        externalId,
        demandCode,
        startAt,
        dueAt,
        completedAt,
        estimatedHours,
        spentHours,
        priority,
        urgency,
        impact,
        projectId,
        requesterId,
        assigneeId,
        hasGithub,
        githubRepoUrl,
        githubCollaborators,
        githubIssueNumber,
        githubIssueUrl,
        githubPrNumber,
        githubPrUrl,
        tags,
        sharedWith,
        notes,
        id,
        userId,
        canManageAll,
      ] = values as [
        string,
        string | null,
        string | null,
        string | null,
        string,
        string | null,
        string | null,
        unknown,
        unknown,
        unknown,
        number | null,
        number,
        string,
        string,
        string,
        string | null,
        string | null,
        string | null,
        number | boolean,
        string | null,
        unknown,
        string | null,
        string | null,
        string | null,
        string | null,
        unknown,
        string | null,
        string,
        string,
        number | boolean,
      ];
      const row = this.state.activities.get(id);
      if (!row || (row.created_by !== userId && !canManageAll)) return resultHeader(0);
      Object.assign(row, {
        name,
        description,
        category,
        activity_type: activityType,
        status,
        external_id: externalId,
        demand_code: demandCode,
        start_at: normalizeDateTime(startAt),
        due_at: normalizeDateTime(dueAt),
        completed_at: normalizeDateTime(completedAt),
        estimated_hours:
          typeof estimatedHours === "number"
            ? estimatedHours
            : estimatedHours === null
              ? null
              : Number(estimatedHours),
        spent_hours: Number(spentHours),
        priority,
        urgency,
        impact,
        priority_score: priorityScore(priority, urgency, impact),
        project_id: projectId,
        requester_id: requesterId,
        assignee_id: assigneeId,
        has_github: Boolean(hasGithub) || Boolean(row.github_issue_id),
        github_repo_url: githubRepoUrl,
        github_collaborators: asStringArray(githubCollaborators),
        github_issue_number: row.github_issue_id ? row.github_issue_number : githubIssueNumber,
        github_issue_url: row.github_issue_id ? row.github_issue_url : githubIssueUrl,
        github_pr_number: githubPrNumber,
        github_pr_url: githubPrUrl,
        tags: asStringArray(tags),
        shared_with: asStringArray(sharedWith),
        notes,
        updated_at: now(),
      });
      return resultHeader(1);
    }

    if (normalized.startsWith("DELETE FROM activities WHERE id = ?")) {
      const id = String(values[0] ?? "");
      const row = this.state.activities.get(id);
      if (!row || (row.created_by !== String(values[1] ?? "") && !values[2]))
        return resultHeader(0);
      return resultHeader(this.state.activities.delete(id) ? 1 : 0);
    }

    if (
      normalized.startsWith("SELECT COUNT(*) AS total,") &&
      normalized.includes("FROM activities")
    ) {
      const activities = Array.from(this.state.activities.values()).filter((row) =>
        isVisibleTo(row, values),
      );
      return rowsResult([
        {
          total: activities.length,
          abertas: activities.filter(
            (row) => row.status === "backlog" || row.status === "planejada",
          ).length,
          em_andamento: activities.filter(
            (row) => row.status === "em_desenvolvimento" || row.status === "em_homologacao",
          ).length,
          concluidas: activities.filter((row) => row.status === "concluida").length,
          atrasadas: activities.filter(
            (row) =>
              row.due_at !== null &&
              new Date(String(row.due_at)).getTime() < Date.now() &&
              row.status !== "concluida",
          ).length,
        },
      ]);
    }

    if (
      normalized.startsWith("SELECT COUNT(*) AS total,") &&
      normalized.includes("FROM projects")
    ) {
      const projects = Array.from(this.state.projects.values()).filter((row) =>
        isVisibleTo(row, values),
      );
      return rowsResult([
        {
          total: projects.length,
          ativos: projects.filter((row) =>
            ["planejado", "em_andamento", "pausado"].includes(row.status),
          ).length,
          concluidos: projects.filter((row) => row.status === "concluido").length,
        },
      ]);
    }

    throw new Error(`Unhandled SQL in test pool: ${normalized}`);
  }
}
