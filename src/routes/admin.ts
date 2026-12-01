import { Router } from "express";
import { SystemConfig, getSystemById, systems } from "../config";
import { SCENARIOS, isScenarioName } from "../chaos/scenarios";
import { clearAll, clearScenario, getActive, setScenario } from "../chaos/state";
import { getActivity, getStats } from "../middleware/activityLog";
import { requireAdmin } from "../middleware/requireAdmin";
import { sendError } from "../middleware/requestId";

const router = Router();
router.use(requireAdmin);

router.param("id", (_req, res, next, id) => {
  const system = getSystemById(Number(id));
  if (!system) return sendError(res, 404, "not_found", "Sistema inexistente");
  res.locals.system = system;
  next();
});

router.get("/systems", (_req, res) => {
  res.json({
    systems: systems.map(({ id, clientId, enabled }) => ({
      id,
      clientId,
      enabled,
      scenario: getActive(id),
      stats: getStats(id),
    })),
    scenarios: Object.entries(SCENARIOS).map(([name, info]) => ({ name, ...info })),
    activity: getActivity(),
  });
});

router.put("/systems/:id/scenario", (req, res) => {
  const system: SystemConfig = res.locals.system;
  const { scenario, times } = req.body || {};
  if (!system.enabled) {
    return sendError(res, 409, "system_disabled", `SYSTEM_${system.id}_SECRET no esta definido`);
  }
  if (!isScenarioName(scenario)) {
    return sendError(res, 400, "invalid_scenario", `Escenarios validos: ${Object.keys(SCENARIOS).join(", ")}`);
  }
  if (times != null && (!Number.isInteger(times) || times < 1)) {
    return sendError(res, 400, "invalid_times", "times debe ser un entero >= 1 (o se omite para persistente)");
  }
  res.json(setScenario(system.id, scenario, times));
});

router.delete("/systems/:id/scenario", (_req, res) => {
  clearScenario(res.locals.system.id);
  res.json({ ok: true });
});

router.delete("/systems", (_req, res) => {
  clearAll();
  res.json({ ok: true });
});

export default router;
