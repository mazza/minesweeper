import { migrateLocale, type LocaleId } from "../i18n/locale.ts";
import type { ModeId } from "./logic.ts";

const KEY = "minesweeper.v1";

export type ModeStats = { best: number | null; wins: number };

export type Persisted = {
  version: 1;
  locale: LocaleId | null;
  muted: boolean;
  mode: ModeId;
  stats: Record<ModeId, ModeStats>;
};

const MODES: ModeId[] = ["beginner", "intermediate", "expert", "noguess"];

function emptyStats(): Record<ModeId, ModeStats> {
  return {
    beginner: { best: null, wins: 0 },
    intermediate: { best: null, wins: 0 },
    expert: { best: null, wins: 0 },
    noguess: { best: null, wins: 0 },
  };
}

export function defaultPersisted(): Persisted {
  return { version: 1, locale: null, muted: false, mode: "beginner", stats: emptyStats() };
}

function isMode(value: unknown): value is ModeId {
  return value === "beginner" || value === "intermediate" || value === "expert" || value === "noguess";
}

export function loadPersisted(): Persisted {
  const base = defaultPersisted();
  if (typeof localStorage === "undefined") return base;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const data = JSON.parse(raw) as Partial<Persisted>;
    const locale = migrateLocale(data.locale);
    if (locale) base.locale = locale;
    if (typeof data.muted === "boolean") base.muted = data.muted;
    if (isMode(data.mode)) base.mode = data.mode;
    if (data.stats && typeof data.stats === "object") {
      for (const mode of MODES) {
        const row = data.stats[mode];
        if (!row) continue;
        const best =
          typeof row.best === "number" && Number.isFinite(row.best) && row.best >= 0 ? Math.floor(row.best) : null;
        const wins =
          typeof row.wins === "number" && Number.isFinite(row.wins) && row.wins >= 0 ? Math.floor(row.wins) : 0;
        base.stats[mode] = { best, wins };
      }
    }
  } catch {
    return defaultPersisted();
  }
  return base;
}

export function savePersisted(data: Persisted) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* private mode / quota */
  }
}
