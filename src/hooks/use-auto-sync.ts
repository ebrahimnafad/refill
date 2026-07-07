import { useEffect, useRef } from "react";
import type { AppStore } from "../types/prescription";

export function useAutoSync(
  store: AppStore | null,
  handleSync: () => void
) {
  const handleRef = useRef(handleSync);

  useEffect(() => { handleRef.current = handleSync; }, [handleSync]);

  useEffect(() => {
    if (!store || !store.settings.autoSyncInterval || !store.sheetUrl) return;
    const ms = store.settings.autoSyncInterval * 60 * 1000;
    const iv = setInterval(() => { handleRef.current(); }, ms);
    return () => clearInterval(iv);
  }, [store, store?.settings.autoSyncInterval, store?.sheetUrl]);
}
