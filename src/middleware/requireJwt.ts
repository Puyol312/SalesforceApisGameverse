import jwt from "jsonwebtoken";
import { NextFunction, Request, Response } from "express";
import { JWT_SECRET, getSystemById } from "../config";
import { sendError } from "./requestId";

interface TokenClaims {
  system?: number;
}

export function requireJwt(req: Request, res: Response, next: NextFunction): void {
  const match = /^Bearer\s+(.+)$/i.exec(req.header("authorization") || "");
  if (!match) {
    sendError(res, 401, "unauthorized", "Missing or malformed Authorization header. Expected: Bearer <token>.");
    return;
  }
  const token = match[1];

  try {
    const claims = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] }) as TokenClaims;
    const system = typeof claims.system === "number" ? getSystemById(claims.system) : undefined;
    if (!system || !system.enabled) {
      sendError(res, 401, "invalid_token", "The access token is invalid.");
      return;
    }
    res.locals.systemId = system.id;
    next();
  } catch (err) {
    // Se decodifica sin verificar solo para saber quien llamo (tracking)
    const decoded = jwt.decode(token) as TokenClaims | null;
    if (decoded && typeof decoded.system === "number" && getSystemById(decoded.system)) {
      res.locals.systemId = decoded.system;
    }
    if (err instanceof jwt.TokenExpiredError) {
      sendError(res, 401, "token_expired", "The access token has expired.");
    } else {
      sendError(res, 401, "invalid_token", "The access token is invalid.");
    }
  }
}
