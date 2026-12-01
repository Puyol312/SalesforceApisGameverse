export type ScenarioArea = "jwt" | "data";

export interface ScenarioInfo {
  area: ScenarioArea;
  description: string;
}

export const SCENARIOS = {
  jwt_invalid_signature: {
    area: "jwt",
    description: "El token se emite con firma invalida; /api/games lo rechaza con 401",
  },
  jwt_expired: {
    area: "jwt",
    description: "El token se emite ya vencido; /api/games lo rechaza con 401",
  },
  token_500: {
    area: "jwt",
    description: "POST /auth/token responde 500",
  },
  token_rejected: {
    area: "jwt",
    description: "POST /auth/token rechaza credenciales validas con 401",
  },
  data_malformed_json: {
    area: "data",
    description: "El body JSON llega truncado y no se puede parsear",
  },
  data_missing_fields: {
    area: "data",
    description: "JSON valido pero faltan campos (title, external_id, price)",
  },
  data_wrong_types: {
    area: "data",
    description: "Tipos incorrectos (price como texto, fechas invalidas, genre numerico)",
  },
  data_duplicates: {
    area: "data",
    description: "external_id repetidos dentro de la respuesta",
  },
  data_slow: {
    area: "data",
    description: "Responde con demora (DATA_SLOW_MS, default 15s) para probar el timeout",
  },
  data_500: {
    area: "data",
    description: "GET /api/games responde 500",
  },
  data_empty: {
    area: "data",
    description: "Devuelve data vacia",
  },
} as const satisfies Record<string, ScenarioInfo>;

export type ScenarioName = keyof typeof SCENARIOS;

export function isScenarioName(value: unknown): value is ScenarioName {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(SCENARIOS, value);
}
