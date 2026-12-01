import cors from "cors";
import express, { NextFunction, Request, Response } from "express";
import path from "path";
import { PORT, validateConfig } from "./config";
import { loadDefaultScenarios } from "./chaos/state";
import { activityLog } from "./middleware/activityLog";
import { requestId, sendError } from "./middleware/requestId";
import adminRouter from "./routes/admin";
import authRouter from "./routes/auth";
import gamesRouter from "./routes/games";

validateConfig();
loadDefaultScenarios();

const app = express();

app.use(cors({ exposedHeaders: ["X-Request-Id"] }));
app.use(requestId);
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(activityLog);

app.use("/panel", express.static(path.join(__dirname, "../public"), { index: "panel.html" }));
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use(authRouter);
app.use(gamesRouter);
app.use("/admin", adminRouter);

app.use((_req, res) => {
  sendError(res, 404, "not_found", "The requested resource was not found.");
});

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.status && err.status < 500) {
    return sendError(res, err.status, "invalid_request", "The request body could not be parsed.");
  }
  sendError(res, 500, "server_error", "An unexpected error occurred. Please try again later.");
});

app.listen(PORT, () => {
  console.log(`Listening at: -> http://localhost:${PORT} <-`);
});
