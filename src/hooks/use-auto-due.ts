import { useEffect } from "react";
import type { AppStore } from "../types/prescription";
import { applyAutoDue } from "../store";

export function useAutoDue(
  store: AppStore | null,
  persist: (next: AppStore) => void
) {
  const count = store ? Object.keys(store.prescriptions).length : 0;
  useEffect(() => {
    if (!store) return;
    const next = applyAutoDue(store);
    if (next) persist(next);
  }, [store, persist, count]);
}
