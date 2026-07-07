import type { AppStore } from "../types/prescription";

export interface StorePort {
  load(): Promise<AppStore>;
  save(store: AppStore): Promise<void>;
}
