import { z } from "zod";

const idSchema = z.string().uuid();
const nullableText = z.string().trim().max(5000).nullable().optional();
const nullableShortText = z.string().trim().max(255).nullable().optional();

function normalizeDateTimeInput(value: unknown) {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toISOString();
}

function normalizeDateInput(value: unknown) {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed;
}

function normalizeBooleanInput(value: unknown) {
  if (value === true || value === false) return value;
  if (value === 1 || value === "1") return true;
  if (value === 0 || value === "0") return false;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return value;
}

export const projectStatusSchema = z.enum([
  "planejado",
  "em_andamento",
  "pausado",
  "concluido",
  "cancelado",
]);
export const activityStatusSchema = z.enum([
  "backlog",
  "planejada",
  "em_desenvolvimento",
  "em_homologacao",
  "bloqueada",
  "concluida",
  "cancelada",
]);
export const prioritySchema = z.enum(["baixa", "media", "alta", "critica"]);
export const impactSchema = z.enum(["baixo", "medio", "alto", "critico"]);

export const projectBaseSchema = z.object({
  name: z.string().trim().min(1).max(255),
  description: nullableText,
  project_type: nullableShortText,
  parent_id: idSchema.nullable().optional(),
  owner_id: idSchema.nullable().optional(),
  status: projectStatusSchema.default("planejado"),
  start_date: z.preprocess(normalizeDateInput, z.string().date().nullable().optional()),
  end_date_planned: z.preprocess(normalizeDateInput, z.string().date().nullable().optional()),
  end_date_actual: z.preprocess(normalizeDateInput, z.string().date().nullable().optional()),
  has_github: z.preprocess(normalizeBooleanInput, z.boolean().default(false)),
  github_repo_url: nullableText,
  github_collaborators: z.array(z.string().trim().min(1).max(120)).default([]),
  tags: z.array(z.string().trim().min(1).max(64)).default([]),
  shared_with: z.array(z.union([idSchema, z.string().trim().email().max(255)])).default([]),
  notes: nullableText,
});

export const requesterBaseSchema = z.object({
  name: z.string().trim().min(1).max(255),
  email: z.string().trim().email().max(255).nullable().optional(),
  area: z.string().trim().max(120).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  notes: nullableText,
});

export const activityBaseSchema = z.object({
  name: z.string().trim().min(1).max(255),
  description: nullableText,
  category: nullableShortText,
  activity_type: nullableShortText,
  status: activityStatusSchema.default("backlog"),
  external_id: nullableShortText,
  demand_code: nullableShortText,
  start_at: z.preprocess(normalizeDateTimeInput, z.string().datetime().nullable().optional()),
  due_at: z.preprocess(normalizeDateTimeInput, z.string().datetime().nullable().optional()),
  completed_at: z.preprocess(normalizeDateTimeInput, z.string().datetime().nullable().optional()),
  estimated_hours: z.coerce.number().positive().max(999999).nullable().optional(),
  spent_hours: z.coerce.number().min(0).max(999999).default(0),
  priority: prioritySchema.default("media"),
  urgency: prioritySchema.default("media"),
  impact: impactSchema.default("medio"),
  project_id: idSchema.nullable().optional(),
  requester_id: idSchema.nullable().optional(),
  assignee_id: idSchema.nullable().optional(),
  has_github: z.preprocess(normalizeBooleanInput, z.boolean().default(false)),
  github_repo_url: nullableText,
  github_collaborators: z.array(z.string().trim().min(1).max(120)).default([]),
  github_issue_number: nullableShortText,
  github_issue_url: nullableText,
  github_pr_number: nullableShortText,
  github_pr_url: nullableText,
  tags: z.array(z.string().trim().min(1).max(64)).default([]),
  shared_with: z.array(z.union([idSchema, z.string().trim().email().max(255)])).default([]),
  notes: nullableText,
});

export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});

export const listProjectsQuerySchema = paginationSchema.extend({
  id: idSchema.optional(),
  status: projectStatusSchema.optional(),
});

export const listRequestersQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(255).optional(),
});

export const listActivitiesQuerySchema = paginationSchema.extend({
  editable_only: z.literal("1").optional(),
  status: activityStatusSchema.optional(),
  priority: prioritySchema.optional(),
  project_id: idSchema.optional(),
  requester_id: idSchema.optional(),
  search: z.string().trim().max(255).optional(),
  start_from: z.preprocess(normalizeDateInput, z.string().date().optional()),
  start_to: z.preprocess(normalizeDateInput, z.string().date().optional()),
  due_from: z.preprocess(normalizeDateInput, z.string().date().optional()),
  due_to: z.preprocess(normalizeDateInput, z.string().date().optional()),
});

export const activityCommentSchema = z.object({
  content: z.string().trim().min(1).max(2000),
});

export type ActivityCommentInput = z.infer<typeof activityCommentSchema>;
export type ProjectInput = z.infer<typeof projectBaseSchema>;
export type RequesterInput = z.infer<typeof requesterBaseSchema>;
export type ActivityInput = z.infer<typeof activityBaseSchema>;
export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;
export type ListRequestersQuery = z.infer<typeof listRequestersQuerySchema>;
export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>;
