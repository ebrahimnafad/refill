import { type RefObject } from "react";
import type { Ghost, Prescription, AppStore } from "../types/prescription";
import { parseCsvToPrescriptions } from "../engine/csv";
import { GHOST_LIFETIME, applyMergeParsed, applySetStatus, applyUndoGhost, applyUpdateSheetUrl, applyImportJson, applyClear, exportAsJson } from "../store";

export interface AppHandlers {
  handleSync: () => Promise<void>;
  pasteSync: (text: string) => void;
  updateSheetUrl: (url: string) => void;
  setStatus: (key: string, patch: Partial<Prescription>) => void;
  undoGhost: (ghost: Ghost) => void;
  undoLatestGhost: () => void;
  dismissGhost: (id: string) => void;
  exportData: () => void;
  importData: (file: File) => void;
  clearAll: () => void;
}

export function useAppHandlers(
  store: AppStore | null,
  persist: (next: AppStore) => void,
  setSyncing: (v: boolean) => void,
  setSyncMsg: (v: string) => void,
  ghosts: Ghost[],
  setGhosts: (updater: Ghost[] | ((prev: Ghost[]) => Ghost[])) => void,
  ghostTimers: RefObject<Record<string, NodeJS.Timeout>>,
): AppHandlers {

  function mergeParsed(parsed: Pick<Prescription, "key" | "insuranceApproval" | "membershipId" | "loyaltyName" | "loyaltyPhone" | "descriptions" | "netValue" | "firstSeenDate">[]) {
    if (!store) return;
    const { store: next, added, duplicates } = applyMergeParsed(store, parsed);
    persist(next);
    setSyncMsg(added > 0 ? `Synced — ${added} new prescription${added === 1 ? "" : "s"} added.${duplicates > 0 ? ` ${duplicates} skipped (already exists).` : ""}` : `Synced — no new prescriptions.${duplicates > 0 ? ` ${duplicates} duplicates skipped.` : ""}`);
  }

  async function handleSync() {
    if (!store) return;
    if (!store.sheetUrl) { setSyncMsg("Add a Google Sheet CSV link first."); return; }
    setSyncing(true); setSyncMsg("");
    try {
      const res = await fetch(store.sheetUrl);
      if (!res.ok) throw new Error("Fetch failed: " + res.status);
      const text = await res.text();
      mergeParsed(parseCsvToPrescriptions(text));
    } catch (e: unknown) {
      setSyncMsg(`Sync failed: ${e instanceof Error ? e.message : "network error"}. Try "Paste CSV" instead.`);
    } finally { setSyncing(false); }
  }

  function updateSheetUrl(url: string) {
    if (!store) return;
    persist(applyUpdateSheetUrl(store, url));
  }

  function setStatus(key: string, patch: Partial<Prescription>) {
    if (!store) return;
    const result = applySetStatus(store, key, patch);
    if (!result) return;
    persist(result.store);
    const { ghostData } = result;
    setGhosts((g) => [...g.slice(-1), ghostData]);
    ghostTimers.current[ghostData.id] = setTimeout(() => {
      setGhosts((g) => g.filter((gh) => gh.id !== ghostData.id));
      delete ghostTimers.current[ghostData.id];
    }, GHOST_LIFETIME);
  }

  function undoGhost(ghost: Ghost) {
    if (!store) return;
    const next = applyUndoGhost(store, ghost);
    if (!next) return;
    persist(next);
    setGhosts((g) => g.filter((gh) => gh.id !== ghost.id));
    clearTimeout(ghostTimers.current[ghost.id]);
    delete ghostTimers.current[ghost.id];
  }

  function undoLatestGhost() {
    const g = ghosts[ghosts.length - 1];
    if (g) undoGhost(g);
  }

  function dismissGhost(id: string) {
    setGhosts((g) => g.filter((gh) => gh.id !== id));
    clearTimeout(ghostTimers.current[id]);
    delete ghostTimers.current[id];
  }

  function exportData() {
    if (!store) return;
    exportAsJson(store);
  }

  function importData(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const next = applyImportJson(reader.result as string);
      if (!next) { setSyncMsg("Could not read that file."); return; }
      persist(next);
      setSyncMsg("Backup restored.");
    };
    reader.readAsText(file);
  }

  function clearAll() {
    if (!store) return;
    if (!store.settings.confirmActions || window.confirm("Erase all local prescription data? This cannot be undone.")) {
      persist(applyClear(store));
      setSyncMsg("All data erased.");
    }
  }

  function pasteSync(text: string) {
    if (text.trim()) mergeParsed(parseCsvToPrescriptions(text));
  }

  return { handleSync, pasteSync, updateSheetUrl, setStatus, undoGhost, undoLatestGhost, dismissGhost, exportData, importData, clearAll };
}
