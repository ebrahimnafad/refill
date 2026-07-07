import { motion } from "framer-motion";
import { Home, ScanLine, ListChecks } from "lucide-react";
import { C } from "../theme/tokens";

export function BottomNav({ tab, setTab, queueCount, dueCount, overdueCount }: { tab: string; setTab: (t: string) => void; queueCount: number; dueCount: number; overdueCount: number }) {
  const items = [
    { id: "home", label: "Home", icon: Home },
    { id: "scan", label: "Scan", icon: ScanLine, badge: queueCount, badgeColor: C.stop },
    { id: "due", label: "Due", icon: ListChecks, badge: dueCount, badgeColor: overdueCount > 0 ? C.urgent : C.hold },
  ];
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex border-t border-t-panel-border bg-panel">
      {items.map(({ id, label, icon: Icon, badge, badgeColor }) => {
        const active = tab === id;
        return (
          <button
            key={id}
            onClick={() => setTab(id)}
            className="relative flex flex-1 cursor-pointer flex-col items-center gap-1 border-none bg-none py-3 transition-colors duration-150" style={{ color: active ? C.go : C.textMuted }}
          >
            <Icon size={21} />
            <span className="font-sans text-[11px] font-semibold">{label}</span>
            {!!badge && (
              <span className="absolute top-1.5 right-[26%] flex h-4 min-w-4 items-center justify-center rounded-full px-[3px] font-mono text-[10px] font-extrabold text-ink" style={{ background: badgeColor }}>
                {badge}
              </span>
            )}
            {active && <motion.div layoutId="nav-indicator" className="absolute inset-x-[20%] top-0 h-0.5 rounded-[1px] bg-go" />}
          </button>
        );
      })}
    </div>
  );
}
