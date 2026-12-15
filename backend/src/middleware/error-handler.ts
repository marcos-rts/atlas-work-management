import type { NextFunction, Request, Response } from "express";
import { randomUUID } from "node:crypto";
import { ZodError } from "zod";

export function errorHandler(error: unknown, req: Request, res: Response, _next: NextFunction) {
  if (res.headersSent) return;

  const candidateStatus = (error as { status?: number } | null)?.status;
  const status =
    error instanceof ZodError
      ? 400
      : typeof candidateStatus === "number" && candidateStatus >= 400 && candidateStatus < 500
        ? candidateStatus
        : 500;
  const suppliedRequestId = req.get("x-request-id");
  const requestId =
    suppliedRequestId && /^[A-Za-z0-9._:-]{1,100}$/.test(suppliedRequestId)
      ? suppliedRequestId
      : randomUUID();
  res.setHeader("X-Request-Id", requestId);

  if (status >= 500) {
    console.error(`[atlas-api] request ${requestId} failed`, error);
  }

  res.status(status).json({
    error: {
      message:
        status >= 500
          ? "Internal server error"
          : error instanceof ZodError
            ? "Invalid request data"
            : error instanceof Error
              ? error.message
              : "Request failed",
      status,
      request_id: requestId,
    },
  });
}
