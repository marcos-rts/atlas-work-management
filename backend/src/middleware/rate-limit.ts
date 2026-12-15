import type { NextFunction, Request, Response } from "express";
import { createHash } from "node:crypto";
import { env } from "../config/env.js";

type Bucket = { count: number; resetAt: number };
const requests = new Map<string, Bucket>();

export function rateLimit(input: {
  limit: number;
  windowMs: number;
  key?: string;
  identityKey?: (req: Request) => string | undefined;
}) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (env.NODE_ENV === "test") return next();
    const now = Date.now();
    const identity = input.identityKey?.(req);
    const key = `${input.key ?? req.path}:${identity ? createHash("sha256").update(identity).digest("hex") : req.ip}`;
    let bucket = requests.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + input.windowMs };
      requests.set(key, bucket);
    }
    bucket.count += 1;
    res.setHeader("RateLimit-Limit", input.limit);
    res.setHeader("RateLimit-Remaining", Math.max(0, input.limit - bucket.count));
    res.setHeader("RateLimit-Reset", Math.ceil(bucket.resetAt / 1000));
    if (bucket.count > input.limit) {
      res.setHeader("Retry-After", Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)));
      return res.status(429).json({ error: { message: "Too many requests", status: 429 } });
    }
    if (requests.size > 10_000) {
      for (const [entryKey, entry] of requests) {
        if (entry.resetAt <= now) requests.delete(entryKey);
      }
    }
    return next();
  };
}
