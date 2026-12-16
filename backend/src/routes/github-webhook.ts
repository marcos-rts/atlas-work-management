import { createHmac, timingSafeEqual } from "node:crypto";
import { raw, Router } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { getPool } from "../db/pool.js";
import { recordGithubIssueClosure } from "../domain/github-activities.js";

export const githubWebhookRouter = Router();

const issueClosedSchema = z.object({
  issue: z.object({
    id: z.number().int().positive().safe(),
    state: z.literal("closed"),
    state_reason: z.string().nullish(),
    closed_at: z.string().datetime({ offset: true }),
  }),
});

githubWebhookRouter.post(
  "/",
  raw({ type: "application/json", limit: "1mb", inflate: false }),
  async (req, res) => {
    if (env.GITHUB_ISSUE_SYNC_MODE !== "webhook") return res.sendStatus(404);
    const secret = env.GITHUB_WEBHOOK_SECRET;
    if (!secret) return res.sendStatus(503);

    const signature = req.get("X-Hub-Signature-256");
    if (!Buffer.isBuffer(req.body) || !signature || !/^sha256=[\da-f]{64}$/i.test(signature)) {
      return res.sendStatus(401);
    }
    const expected = createHmac("sha256", secret).update(req.body).digest();
    if (!timingSafeEqual(expected, Buffer.from(signature.slice(7), "hex"))) {
      return res.sendStatus(401);
    }

    if (req.get("X-GitHub-Event") !== "issues") return res.sendStatus(204);
    let payload: unknown;
    try {
      payload = JSON.parse(req.body.toString("utf8"));
    } catch {
      return res.sendStatus(400);
    }
    if ((payload as { action?: string } | null)?.action !== "closed") return res.sendStatus(204);
    const { issue } = issueClosedSchema.parse(payload);
    const pool = getPool();
    if (!pool) return res.sendStatus(503);
    await recordGithubIssueClosure(pool, {
      id: issue.id,
      closedAt: new Date(issue.closed_at),
      reason: issue.state_reason ?? null,
    });
    return res.sendStatus(204);
  },
);
