import { NextFunction, Request, Response } from "express";
import { ADMIN_API_KEY, safeEqual } from "../config";
import { sendError } from "./requestId";

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const key = req.header("x-admin-key");
  if (!key || !safeEqual(key, ADMIN_API_KEY)) {
    sendError(res, 401, "unauthorized", "x-admin-key invalida o ausente");
    return;
  }
  next();
}
