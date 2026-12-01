import { Router } from "express";
import { DATA_SLOW_MS } from "../config";
import { ScenarioName } from "../chaos/scenarios";
import { consume } from "../chaos/state";
import { loadGames } from "../data/loadGames";
import { Game, withLiveFields } from "../data/liveFields";
import { requireJwt } from "../middleware/requireJwt";
import { sendError } from "../middleware/requestId";

const router = Router();
const games = loadGames();

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

function parseIntParam(value: unknown, fallback: number): number | null {
  if (value === undefined) return fallback;
  const n = Number(value);
  return Number.isInteger(n) ? n : null;
}

type Row = Record<string, unknown>;

/** Altera cada n-esimo item de la pagina. */
const everyNth = (page: Game[], rules: [number, (row: Row, page: Game[]) => void][]): Row[] =>
  page.map((g, i) => {
    const row: Row = { ...g };
    for (const [n, apply] of rules) if (i % n === 0) apply(row, page);
    return row;
  });

const TRANSFORMS: Partial<Record<ScenarioName, (page: Game[]) => unknown[]>> = {
  data_empty: () => [],
  data_missing_fields: (page) =>
    everyNth(page, [
      [2, (r) => delete r.title],
      [3, (r) => delete r.external_id],
      [5, (r) => delete r.price],
    ]),
  data_wrong_types: (page) =>
    everyNth(page, [
      [2, (r) => (r.price = "N/A")],
      [3, (r) => (r.release_date = "31/31/2024")],
      [4, (r) => (r.genre = 123)],
      [5, (r) => (r.updated_at = "yesterday")],
    ]),
  data_duplicates: (page) => everyNth(page, [[3, (r, p) => (r.external_id = p[0].external_id)]]),
};

router.get("/api/games", requireJwt, async (req, res) => {
  const limit = parseIntParam(req.query.limit, DEFAULT_LIMIT);
  const offset = parseIntParam(req.query.offset, 0);
  if (limit === null || offset === null || limit < 1 || limit > MAX_LIMIT || offset < 0) {
    return sendError(res, 400, "invalid_request", `limit must be between 1 and ${MAX_LIMIT}, and offset must be 0 or greater.`);
  }

  const scenario = consume(res.locals.systemId, "data");
  res.locals.scenario = scenario;

  if (scenario === "data_500") {
    return sendError(res, 500, "server_error", "An unexpected error occurred. Please try again later.");
  }
  if (scenario === "data_slow") {
    await new Promise((resolve) => setTimeout(resolve, DATA_SLOW_MS));
  }

  const page = games.slice(offset, offset + limit).map(withLiveFields);
  const transform = scenario && TRANSFORMS[scenario];
  const data = transform ? transform(page) : page;
  const total = scenario === "data_empty" ? 0 : games.length;

  const payload = {
    request_id: res.locals.requestId,
    generated_at: new Date().toISOString(),
    total,
    limit,
    offset,
    data,
  };

  if (scenario === "data_malformed_json") {
    const text = JSON.stringify(payload);
    return res.status(200).type("application/json").send(text.slice(0, Math.floor(text.length / 2)));
  }

  res.json(payload);
});

export default router;
