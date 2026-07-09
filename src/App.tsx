import { useState, useEffect, useRef, useCallback, useMemo } from "react";

import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw } from "lucide-react";
import { C } from "./theme/tokens";
import type { Ghost, AppStore } from "./types/prescription";

import { SFX } from "./engine/sound";
import { ToastProvider } from "./ui/toast";
import { GhostStack } from "./ui/ghost";
import { BottomNav } from "./ui/bottom-nav";
import { NetworkStatus } from "./ui/network-status";
import { HomeScreen } from "./screens/home";
import { ScanScreen } from "./screens/scan";
import { DueScreen } from "./screens/due";
import { Onboarding } from "./screens/onboarding";
import { GHOST_LIFETIME } from "./store";
import { selectQueueByValue, selectDue, selectScheduled, selectDispensed, selectNotified, selectOverdueCount } from "./store/selectors";
import { LocalStorageAdapter } from "./store/adapters/local-storage";
import { useKeyboardShortcuts } from "./hooks/use-keyboard-shortcuts";
import { useSwipeTabs } from "./hooks/use-swipe-tabs";
import { useAutoDue } from "./hooks/use-auto-due";
import { useAutoSync } from "./hooks/use-auto-sync";
import { useAppHandlers } from "./hooks/use-app-handlers";



/* ==================================================================== */
/*  Main App                                                             */
/* ==================================================================== */
export default function App() {
  const [store, setStore] = useState<AppStore | null>(null);
  const storePort = useMemo(() => new LocalStorageAdapter(), []);
  const [tab, setTab] = useState("home");
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const ghostTimers = useRef<Record<string, NodeJS.Timeout>>({});
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { storePort.load().then((s) => { setStore(s); setShowOnboarding(!s.lastSync && Object.keys(s.prescriptions).length === 0); }); }, [storePort]);

  // Cleanup timers
  useEffect(() => () => { Object.values(ghostTimers.current).forEach(clearTimeout); }, []);

  // Persist
  const persist = useCallback((next: AppStore) => { setStore(next); storePort.save(next); }, [storePort]);

  const handlers = useAppHandlers(store, persist, setSyncing, setSyncMsg, ghosts, setGhosts, ghostTimers);

  useAutoDue(store, persist);
  useAutoSync(store, handlers.handleSync);

  useKeyboardShortcuts(searchRef, setTab, handlers.undoLatestGhost);
  const { onTouchStartNav, onTouchEndNav } = useSwipeTabs(tab, setTab);

  useEffect(() => { if (store) SFX.enabled = store.settings.soundEnabled; }, [store, store?.settings.soundEnabled]);

  const queue = selectQueueByValue(store);
  const due = selectDue(store);
  const scheduled = selectScheduled(store);
  const dispensed = selectDispensed(store);
  const notified = selectNotified(store);
  const overdueCount = selectOverdueCount(store);
  const vipCount = store ? Object.values(store.prescriptions).filter(p => p.source === "vip").length : 0;

  if (!store) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink">
        <RefreshCw className="animate-spin" size={26} color={C.go} />
      </div>
    );
  }

  return (
    <ToastProvider>
      <div
        className="flex min-h-screen flex-col bg-ink font-sans text-text-primary"
        onTouchStart={onTouchStartNav}
        onTouchEnd={onTouchEndNav}
      >
        <NetworkStatus />
        <div className="flex-1 overflow-y-auto pb-24">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.15 }}
            >
              {tab === "home" && (
                <HomeScreen
                  store={store} queue={queue} due={due} scheduled={scheduled} dispensed={dispensed}
                  syncing={syncing} syncMsg={syncMsg} vipCount={vipCount}
                  onUrlChange={handlers.updateSheetUrl} onVipUrlChange={handlers.updateVipSheetUrl}
                  onSync={handlers.handleSync}
                  onPasteSync={handlers.pasteSync} onVipPasteSync={handlers.pasteVipSync}
                  onExport={handlers.exportData} onImportClick={() => fileInputRef.current?.click()} onClearAll={handlers.clearAll}
                  onNavigate={setTab} onSaveSettings={(s) => persist(s)}
                />
              )}
              {tab === "scan" && <ScanScreen queue={queue} onAction={handlers.setStatus} />}
              {tab === "due" && <DueScreen items={[...due, ...scheduled, ...dispensed, ...notified]} onAction={handlers.setStatus} settings={store.settings} />}

            </motion.div>
          </AnimatePresence>
        </div>

        <input ref={fileInputRef} type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && handlers.importData(e.target.files[0])} />

        <GhostStack ghosts={ghosts} onUndo={handlers.undoGhost} onDismiss={handlers.dismissGhost} lifetime={GHOST_LIFETIME} />
        <BottomNav tab={tab} setTab={setTab} queueCount={queue.length} dueCount={due.length} overdueCount={overdueCount} />

        <AnimatePresence>
          {showOnboarding && <Onboarding onComplete={() => setShowOnboarding(false)} />}
        </AnimatePresence>
      </div>
    </ToastProvider>
  );
}
