import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Undo2 } from "lucide-react";
import type { Ghost } from "../types/prescription";

export function GhostToast({ ghost, onUndo, onDismiss, lifetime, index }: { ghost: Ghost; onUndo: (g: Ghost) => void; onDismiss: (id: string) => void; lifetime: number; index: number }) {
  const [pct, setPct] = useState(100);
  useEffect(() => {
    const start = Date.now();
    const iv = setInterval(() => {
      const left = Math.max(0, 100 - ((Date.now() - start) / lifetime) * 100);
      setPct(left);
      if (left <= 0) clearInterval(iv);
    }, 100);
    return () => clearInterval(iv);
  }, [ghost.id, lifetime]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1 - index * 0.25, y: 0, scale: 1 - index * 0.04 }}
      exit={{ opacity: 0, y: 10, scale: 0.9 }}
      className="relative mb-2 overflow-hidden rounded-[10px] bg-paper px-3 py-[10px] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)]"
    >
      <div className="absolute bottom-0 left-0 h-[3px] bg-hold" style={{ width: `${pct}%`, transition: "width 100ms linear" }} />
      <div className="flex items-center justify-between gap-[10px]">
        <div className="min-w-0">
          <p className="m-0 truncate font-mono text-[12.5px] font-extrabold text-ink-print">{ghost.name}</p>
          <p className="mt-px text-[11px] text-paper-muted">{ghost.label}</p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button onClick={() => onUndo(ghost)} className="flex cursor-pointer items-center gap-1 rounded-[7px] border-none bg-ink-print px-3 py-[7px] text-xs font-bold text-paper">
            <Undo2 size={12} /> Undo
          </button>
          <button onClick={() => onDismiss(ghost.id)} aria-label="Dismiss" className="cursor-pointer border-none bg-none px-1 text-base text-paper-muted">×</button>
        </div>
      </div>
    </motion.div>
  );
}

export function GhostStack({ ghosts, onUndo, onDismiss, lifetime }: { ghosts: Ghost[]; onUndo: (g: Ghost) => void; onDismiss: (id: string) => void; lifetime: number }) {
  if (ghosts.length === 0) return null;
  const visible = ghosts.slice(-2).reverse();
  return (
    <div className="fixed inset-x-[14px] bottom-[78px] z-30">
      <AnimatePresence>
        {visible.map((g, i) => (
          <GhostToast key={g.id} ghost={g} onUndo={onUndo} onDismiss={onDismiss} lifetime={lifetime} index={i} />
        ))}
      </AnimatePresence>
    </div>
  );
}
