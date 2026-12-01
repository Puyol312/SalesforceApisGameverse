import { randomUUID } from "crypto";
import { NextFunction, Request, Response } from "express";

export function requestId(_req: Request, res: Response, next: NextFunction): void {
  const id = `req_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
  res.locals.requestId = id;
  res.setHeader("X-Request-Id", id);
  next();
}

export function sendError(res: Response, status: number, error: string, message: string) {
  return res.status(status).json({ error, message, request_id: res.locals.requestId });
}
