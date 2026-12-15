import { randomBytes, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";

export const CSRF_COOKIE_NAME = "atlas_csrf";

export function setCsrfCookie(res: Response) {
  const token = randomBytes(32).toString("hex");
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isAllowedOrigin(req: Request, origin: string) {
  if (env.ALLOWED_ORIGINS.includes(origin)) return true;
  try {
    const parsedOrigin = new URL(origin);
    const forwardedHost = req.get("x-forwarded-host")?.split(",")[0]?.trim();
    const requestHost = forwardedHost || req.get("host");
    const forwardedProtocol = req.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const requestProtocol = forwardedProtocol || req.protocol;
    return parsedOrigin.host === requestHost && parsedOrigin.protocol === `${requestProtocol}:`;
  } catch {
    return false;
  }
}

export function csrfProtection(req: Request, res: Response, next: NextFunction) {
  if (env.NODE_ENV === "test") return next();
  if (!unsafeMethods.has(req.method)) {
    if (req.cookies?.[env.SESSION_COOKIE_NAME] && !req.cookies?.[CSRF_COOKIE_NAME]) {
      setCsrfCookie(res);
    }
    return next();
  }

  const origin = req.get("origin");
  if (origin && !isAllowedOrigin(req, origin)) {
    return res.status(403).json({ error: { message: "Invalid request origin", status: 403 } });
  }

  // Cookie-authenticated browser requests need a same-origin token in addition
  // to SameSite cookies. Requests without a session cookie (for example login)
  // are protected by the strict Origin allowlist above.
  if (!req.cookies?.[env.SESSION_COOKIE_NAME]) return next();
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get("x-atlas-csrf");
  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string" ||
    cookieToken.length !== headerToken.length ||
    !timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken))
  ) {
    return res.status(403).json({ error: { message: "Invalid CSRF token", status: 403 } });
  }
  return next();
}
