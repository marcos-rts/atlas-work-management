import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { getTokenTtlSeconds } from "./session.js";
import type { SessionClaims } from "./types.js";

function getJwtSecret() {
  if (!env.JWT_SECRET) {
    throw new Error("JWT_SECRET is required");
  }
  return env.JWT_SECRET;
}

export function signSessionToken(claims: SessionClaims) {
  return jwt.sign(claims, getJwtSecret(), { expiresIn: getTokenTtlSeconds() });
}

export function verifySessionToken(token: string) {
  return jwt.verify(token, getJwtSecret()) as SessionClaims;
}
