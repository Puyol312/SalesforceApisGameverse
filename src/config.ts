import { createHash, timingSafeEqual } from "crypto";
import dotenv from "dotenv";
dotenv.config({ quiet: true });

export const PORT = Number(process.env.PORT) || 8080;
export const JWT_SECRET = process.env.JWT_SECRET || "";
export const ADMIN_API_KEY = process.env.ADMIN_API_KEY || "";
export const JWT_EXPIRES_IN_SECONDS = Number(process.env.JWT_EXPIRES_IN_SECONDS) || 3600;
export const DATA_SLOW_MS = Number(process.env.DATA_SLOW_MS) || 15000;

const SYSTEM_COUNT = 6;

export interface SystemConfig {
  id: number;
  clientId: string;
  secret: string | undefined;
  enabled: boolean;
}

export const systems: SystemConfig[] = Array.from({ length: SYSTEM_COUNT }, (_, i) => {
  const id = i + 1;
  const secret = process.env[`SYSTEM_${id}_SECRET`] || undefined;
  return { id, clientId: `system-${id}`, secret, enabled: !!secret };
});

export function getSystemById(id: number): SystemConfig | undefined {
  return systems.find((s) => s.id === id);
}

export function getSystemByClientId(clientId: string): SystemConfig | undefined {
  return systems.find((s) => s.clientId === clientId);
}

export function safeEqual(a: string, b: string): boolean {
  const hash = (v: string) => createHash("sha256").update(v).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export function validateConfig(): void {
  const missing = ["JWT_SECRET", "ADMIN_API_KEY"].filter((k) => !process.env[k]);
  if (missing.length) {
    console.error(`Faltan variables de entorno obligatorias: ${missing.join(", ")}`);
    process.exit(1);
  }
  for (const s of systems) {
    if (!s.enabled) console.warn(`SYSTEM_${s.id}_SECRET no definido: ${s.clientId} deshabilitado`);
  }
}
