import type { StorePort } from "../port";
import type { AppStore } from "../../types/prescription";
import { emptyStore } from "../index";

export class InMemoryAdapter implements StorePort {
  private store: AppStore;

  constructor(initial?: AppStore) {
    this.store = initial ? { ...emptyStore(), ...initial } : emptyStore();
  }

  async load(): Promise<AppStore> {
    return this.store;
  }

  async save(store: AppStore): Promise<void> {
    this.store = store;
  }
}
