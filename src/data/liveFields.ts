import { GameRecord } from "./loadGames";

export interface Game extends GameRecord {
  active_players: number;
  updated_at: string;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const NOTES: ((v: string, d: string) => string)[] = [
  (v, d) => `Patch ${v} released on ${d} with performance improvements.`,
  (v, d) => `Update ${v} (${d}) fixes crashes reported by players.`,
  (v, d) => `Hotfix ${v} deployed on ${d} to address matchmaking issues.`,
  (v, d) => `Version ${v} adds new cosmetic items. Released ${d}.`,
  (v, d) => `Seasonal event started on ${d} alongside patch ${v}.`,
  (v, d) => `Balance update ${v} went live on ${d}.`,
  (v, d) => `Patch ${v} (${d}) improves loading times on all platforms.`,
  (v, d) => `New difficulty modes added in version ${v} on ${d}.`,
  (v, d) => `Update ${v} released ${d}: UI and accessibility improvements.`,
  (v, d) => `Limited-time discount announced on ${d}; current build ${v}.`,
  (v, d) => `Version ${v} adds cross-save support. Released ${d}.`,
  (v, d) => `Server maintenance completed on ${d}; client updated to ${v}.`,
  (v, d) => `Patch ${v} on ${d} adds two new maps.`,
  (v, d) => `Community challenge launched on ${d} with update ${v}.`,
  (v, d) => `Update ${v} (${d}) resolves save-file corruption on some devices.`,
  (v, d) => `Version ${v} released ${d} with new localization languages.`,
  (v, d) => `Patch ${v} deployed ${d}: audio and subtitle fixes.`,
  (v, d) => `DLC pre-orders opened on ${d}; base game updated to ${v}.`,
  (v, d) => `Anti-cheat improvements shipped in ${v} on ${d}.`,
  (v, d) => `Update ${v} on ${d} improves controller support.`,
];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function recentDate(maxDaysAgo: number): string {
  const d = new Date(Date.now() - randInt(0, maxDaysAgo) * 86_400_000);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

export function withLiveFields(g: GameRecord): Game {
  const version = `${randInt(1, 4)}.${randInt(0, 9)}.${randInt(0, 12)}`;
  const note = NOTES[randInt(0, NOTES.length - 1)](version, recentDate(14));
  return {
    ...g,
    description: `${g.description} ${note}`,
    rating: Math.round((g.rating + Math.random() * 0.4 - 0.2) * 10) / 10,
    active_players: randInt(g.platform === "Mobile" ? 2_000 : 300, g.platform === "Mobile" ? 250_000 : 60_000),
    updated_at: new Date(Date.now() - randInt(0, 600_000)).toISOString(),
  };
}
