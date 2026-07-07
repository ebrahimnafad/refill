import type { StorePort } from "../port";
import type { AppStore } from "../../types/prescription";
import { emptyStore, emptySettings } from "../index";

const STORE_KEY = "rx-tracker-store";

export class LocalStorageAdapter implements StorePort {
  async load(): Promise<AppStore> {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...emptyStore(), ...parsed, settings: { ...emptySettings(), ...parsed.settings } };
      }
    } catch { /* noop */ }
    return emptyStore();
  }

  async save(store: AppStore): Promise<void> {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch (e) {
      console.error("Storage save failed", e);
    }
  }
}
