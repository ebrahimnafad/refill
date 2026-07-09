import type { AppStore, Ghost, Prescription, AppSettings } from "../types/prescription";
import { nowISO, todayISO, appendHistory } from "../engine/helpers";
import { downloadJson } from "../engine/download";

export const GHOST_LIFETIME = 6000;

export const ACTION_LABELS: Record<string, string> = {
  due: "Marked due today",
  dispensed: "Dispensed — closed",
  notified: "Patient notified",
  scheduled: "Rescheduled",
  queue: "Returned to queue",
};

export function emptySettings(): AppSettings {
  return {
    soundEnabled: true,
    autoSyncInterval: 0,
    reducedMotion: false,
    confirmActions: true,
    defaultSort: "date",
    theme: "dark",
    pharmacyName: "صيدلية الدواء",
    branchNumber: "558",
    branchAddress: "بجوار دوار النمله",
    mapsLink: "https://maps.app.goo.gl/pkLTiqxx2fR3qXdb7",
  };
}

export function emptyStore(): AppStore {
  return {
    sheetUrl: "",
    vipSheetUrl: "",
    lastSync: null,
    prescriptions: {},
    settings: emptySettings(),
  };
}

export interface MergeResult {
  store: AppStore;
  added: number;
  duplicates: number;
}

export function applyMergeParsed(store: AppStore, parsed: Pick<Prescription, "key" | "insuranceApproval" | "membershipId" | "loyaltyName" | "loyaltyPhone" | "descriptions" | "netValue" | "firstSeenDate" | "source">[]): MergeResult {
  const next: AppStore = { ...store, prescriptions: { ...store.prescriptions }, lastSync: nowISO() };
  let added = 0;
  let duplicates = 0;
  parsed.forEach((p) => {
    if (next.prescriptions[p.key]) {
      duplicates++;
    } else {
      next.prescriptions[p.key] = { ...p, status: "queue", createdAt: nowISO(), history: [{ action: "imported", timestamp: nowISO() }] };
      added++;
    }
  });
  return { store: next, added, duplicates };
}

export interface GhostData {
  id: string;
  key: string;
  prevState: Prescription;
  label: string;
  name: string;
}

export function applySetStatus(
  store: AppStore,
  key: string,
  patch: Partial<Prescription>
): { store: AppStore; ghostData: GhostData } | null {
  const p = store.prescriptions[key];
  if (!p) return null;
  const prevState = JSON.parse(JSON.stringify(p));
  const next: AppStore = {
    ...store,
    prescriptions: { ...store.prescriptions, [key]: { ...p, ...patch } },
  };
  const label = ACTION_LABELS[patch.status || "updated"] || "Updated";
  return {
    store: next,
    ghostData: { id: `${key}-${Date.now()}`, key, prevState, label, name: p.loyaltyName },
  };
}

export function applyUndoGhost(store: AppStore, ghost: Ghost): AppStore | null {
  if (!ghost.prevState) return null;
  return { ...store, prescriptions: { ...store.prescriptions, [ghost.key]: ghost.prevState } };
}

export function applyUpdateSheetUrl(store: AppStore, url: string): AppStore {
  return { ...store, sheetUrl: url };
}

export function applyUpdateVipSheetUrl(store: AppStore, url: string): AppStore {
  return { ...store, vipSheetUrl: url };
}

export function applyImportJson(raw: string): AppStore | null {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed.prescriptions) return null;
    return { ...parsed, settings: { ...emptySettings(), ...parsed.settings } };
  } catch {
    return null;
  }
}

export function applyClear(store: AppStore): AppStore {
  return { ...emptyStore(), settings: store.settings };
}

export function applyAutoDue(store: AppStore): AppStore | null {
  const today = todayISO();
  let changed = false;
  const next = { ...store, prescriptions: { ...store.prescriptions } };
  Object.values(next.prescriptions).forEach((p) => {
    if (p.status === "scheduled" && p.dueDate && p.dueDate <= today) {
      next.prescriptions[p.key] = { ...p, status: "due", history: appendHistory(p, "auto-due", `Due date ${p.dueDate} reached`) };
      changed = true;
    }
  });
  return changed ? next : null;
}

export function exportAsJson(store: AppStore): void {
  downloadJson(store);
}
