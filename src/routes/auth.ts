import jwt from "jsonwebtoken";
import { Request, Router } from "express";
import { JWT_EXPIRES_IN_SECONDS, JWT_SECRET, getSystemByClientId, safeEqual } from "../config";
import { consume } from "../chaos/state";
import { sendError } from "../middleware/requestId";

const router = Router();

function readCredentials(req: Request) {
  const body = req.body || {};
  let clientId: unknown = body.client_id;
  let clientSecret: unknown = body.client_secret;

  const basic = /^Basic\s+(.+)$/i.exec(req.header("authorization") || "");
  if (basic && (!clientId || !clientSecret)) {
    const [id, ...rest] = Buffer.from(basic[1], "base64").toString("utf8").split(":");
    clientId = clientId || id;
    clientSecret = clientSecret || rest.join(":");
  }
  return {
    clientId: typeof clientId === "string" ? clientId : "",
    clientSecret: typeof clientSecret === "string" ? clientSecret : "",
  };
}

router.post("/auth/token", (req, res) => {
  const { clientId, clientSecret } = readCredentials(req);
  if (!clientId || !clientSecret) {
    return sendError(res, 400, "invalid_request", "client_id and client_secret are required.");
  }

  const system = getSystemByClientId(clientId);
  if (!system || !system.enabled || !safeEqual(clientSecret, system.secret as string)) {
    return sendError(res, 401, "invalid_client", "Invalid client credentials.");
  }
  res.locals.systemId = system.id;

  const scenario = consume(system.id, "jwt");
  res.locals.scenario = scenario;

  if (scenario === "token_500") {
    return sendError(res, 500, "server_error", "An unexpected error occurred. Please try again later.");
  }
  if (scenario === "token_rejected") {
    return sendError(res, 401, "invalid_client", "Invalid client credentials.");
  }

  const now = Math.floor(Date.now() / 1000);
  const claims = { sub: system.clientId, system: system.id };
  let token: string;

  if (scenario === "jwt_expired") {
    token = jwt.sign({ ...claims, iat: now - 7200, exp: now - 3600 }, JWT_SECRET, { algorithm: "HS256" });
  } else if (scenario === "jwt_invalid_signature") {
    token = jwt.sign(claims, `${JWT_SECRET}:x`, { algorithm: "HS256", expiresIn: JWT_EXPIRES_IN_SECONDS });
  } else {
    token = jwt.sign(claims, JWT_SECRET, { algorithm: "HS256", expiresIn: JWT_EXPIRES_IN_SECONDS });
  }

  res.json({ access_token: token, token_type: "Bearer", expires_in: JWT_EXPIRES_IN_SECONDS });
});

export default router;
