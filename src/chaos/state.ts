import { getSystemById } from "../config";
import { SCENARIOS, ScenarioArea, ScenarioName, isScenarioName } from "./scenarios";

export interface ActiveScenario {
  scenario: ScenarioName;
  /** null = persistente; numero = cantidad de requests que quedan */
  remaining: number | null;
  since: string;
}

const state = new Map<number, ActiveScenario>();

export function setScenario(systemId: number, scenario: ScenarioName, times?: number | null): ActiveScenario {
  const active: ActiveScenario = {
    scenario,
    remaining: times ?? null,
    since: new Date().toISOString(),
  };
  state.set(systemId, active);
  return active;
}

export function clearScenario(systemId: number): void {
  state.delete(systemId);
}

export function clearAll(): void {
  state.clear();
}

export function getActive(systemId: number): ActiveScenario | null {
  return state.get(systemId) ?? null;
}

/**
 * Devuelve el escenario del sistema si aplica al area indicada y consume
 * un uso (si tiene limite). Devuelve null si no hay escenario para esa area.
 */
export function consume(systemId: number, area: ScenarioArea): ScenarioName | null {
  const active = state.get(systemId);
  if (!active || SCENARIOS[active.scenario].area !== area) return null;
  if (active.remaining !== null) {
    active.remaining -= 1;
    if (active.remaining <= 0) state.delete(systemId);
  }
  return active.scenario;
}

/** Aplica DEFAULT_SCENARIOS, p.ej. {"1":"jwt_invalid_signature"} (el estado se pierde en cada redeploy). */
export function loadDefaultScenarios(raw = process.env.DEFAULT_SCENARIOS): void {
  if (!raw) return;
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw);
  } catch {
    console.warn("DEFAULT_SCENARIOS no es un JSON valido, se ignora");
    return;
  }
  for (const [id, scenario] of Object.entries(parsed)) {
    const system = getSystemById(Number(id));
    if (system?.enabled && isScenarioName(scenario)) {
      setScenario(system.id, scenario);
      console.log(`Escenario inicial: ${system.clientId} -> ${scenario}`);
    } else {
      console.warn(`DEFAULT_SCENARIOS: se ignora "${id}": "${scenario}"`);
    }
  }
}
