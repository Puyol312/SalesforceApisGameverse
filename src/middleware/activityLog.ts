import { NextFunction, Request, Response } from "express";

export interface ActivityEntry {
  time: string;
  systemId: number | null;
  method: string;
  endpoint: string;
  status: number;
  scenario: string | null;
  ms: number;
}

export interface SystemStats {
  requests: number;
  errors: number;
  lastSeen: string | null;
  lastEndpoint: string | null;
  lastStatus: number | null;
}

const MAX_ENTRIES = 100;
const TRACKED = new Set(["/auth/token", "/api/games"]);

const entries: ActivityEntry[] = [];
const stats = new Map<number, SystemStats>();

export function getStats(systemId: number): SystemStats {
  return (
    stats.get(systemId) ?? {
      requests: 0,
      errors: 0,
      lastSeen: null,
      lastEndpoint: null,
      lastStatus: null,
    }
  );
}

export function getActivity(): ActivityEntry[] {
  return [...entries].reverse();
}

function record(entry: ActivityEntry): void {
  entries.push(entry);
  if (entries.length > MAX_ENTRIES) entries.shift();
  if (entry.systemId === null) return;
  const s = getStats(entry.systemId);
  s.requests += 1;
  if (entry.status === 0 || entry.status >= 400) s.errors += 1;
  s.lastSeen = entry.time;
  s.lastEndpoint = entry.endpoint;
  s.lastStatus = entry.status;
  stats.set(entry.systemId, s);
}

export function activityLog(req: Request, res: Response, next: NextFunction): void {
  if (!TRACKED.has(req.path)) return next();
  const start = Date.now();
  res.on("close", () => {
    record({
      time: new Date().toISOString(),
      systemId: typeof res.locals.systemId === "number" ? res.locals.systemId : null,
      method: req.method,
      endpoint: req.path,
      status: res.writableFinished ? res.statusCode : 0,
      scenario: res.locals.scenario ?? null,
      ms: Date.now() - start,
    });
  });
  next();
}
