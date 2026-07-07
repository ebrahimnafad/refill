import React from "react";
import { C } from "../theme/tokens";
import { Modal } from "./primitives";
import type { AppSettings } from "../types/prescription";

export function SettingsModal({ settings, onUpdate, onClose }: { settings: AppSettings; onUpdate: (s: AppSettings) => void; onClose: () => void }) {
  const s = settings;
  const row = (label: string, children: React.ReactNode) => (
    <div className="flex items-center justify-between border-b border-b-panel-border py-[10px]">
      <span className="text-[13px]">{label}</span>
      {children}
    </div>
  );
  return (
    <Modal onClose={onClose} title="Settings">
      {row("Sound Effects",
        <button onClick={() => onUpdate({ ...s, soundEnabled: !s.soundEnabled })} className="flex h-6 w-11 cursor-pointer items-center rounded-[20px] border-none p-0.5" style={{ background: s.soundEnabled ? C.go : C.panelBorder, justifyContent: s.soundEnabled ? "flex-end" : "flex-start" }}>
          <div className="size-5 rounded-full bg-white" />
        </button>
      )}
      {row("Confirm Destructive Actions",
        <button onClick={() => onUpdate({ ...s, confirmActions: !s.confirmActions })} className="flex h-6 w-11 cursor-pointer items-center rounded-[20px] border-none p-0.5" style={{ background: s.confirmActions ? C.go : C.panelBorder, justifyContent: s.confirmActions ? "flex-end" : "flex-start" }}>
          <div className="size-5 rounded-full bg-white" />
        </button>
      )}
      {row("Default Sort",
        <select
          value={s.defaultSort}
          onChange={(e) => onUpdate({ ...s, defaultSort: e.target.value as AppSettings["defaultSort"] })}
          className="rounded-md border border-panel-border bg-ink px-[10px] py-[5px] text-xs text-text-primary"
        >
          <option value="date">Date Added</option>
          <option value="value">Value (High→Low)</option>
          <option value="name">Name (A→Z)</option>
        </select>
      )}
      {row("Auto-Sync Interval",
        <select
          value={s.autoSyncInterval}
          onChange={(e) => onUpdate({ ...s, autoSyncInterval: Number(e.target.value) })}
          className="rounded-md border border-panel-border bg-ink px-[10px] py-[5px] text-xs text-text-primary"
        >
          <option value={0}>Off</option>
          <option value={1}>Every 1 min</option>
          <option value={5}>Every 5 min</option>
          <option value={15}>Every 15 min</option>
          <option value={30}>Every 30 min</option>
        </select>
      )}
      <div className="mt-4 rounded-lg border border-panel-border bg-panel p-3">
        <p className="m-0 mb-2 text-[11px] text-text-muted">PHARMACY INFO</p>
        <div className="flex flex-col gap-2">
          <input value={s.pharmacyName} onChange={(e) => onUpdate({ ...s, pharmacyName: e.target.value })} placeholder="Pharmacy name" className="w-full rounded-md border border-panel-border bg-ink px-[10px] py-[5px] text-xs text-text-primary outline-none" />
          <input value={s.branchNumber} onChange={(e) => onUpdate({ ...s, branchNumber: e.target.value })} placeholder="Branch number" className="w-full rounded-md border border-panel-border bg-ink px-[10px] py-[5px] text-xs text-text-primary outline-none" />
          <input value={s.branchAddress} onChange={(e) => onUpdate({ ...s, branchAddress: e.target.value })} placeholder="Branch address" className="w-full rounded-md border border-panel-border bg-ink px-[10px] py-[5px] text-xs text-text-primary outline-none" />
          <input value={s.mapsLink} onChange={(e) => onUpdate({ ...s, mapsLink: e.target.value })} placeholder="Google Maps link" className="w-full rounded-md border border-panel-border bg-ink px-[10px] py-[5px] text-xs text-text-primary outline-none" />
        </div>
      </div>
      <div className="mt-4 rounded-lg border border-panel-border bg-ink p-3">
        <p className="m-0 mb-1.5 text-[11px] text-text-muted">STORAGE INFO</p>
        <p className="m-0 font-mono text-xs text-paper-muted">
          {(() => {
            try {
              const bytes = new Blob([JSON.stringify(localStorage)]).size;
              return `${(bytes / 1024).toFixed(1)} KB used in localStorage`;
            } catch { return "Storage info unavailable"; }
          })()}
        </p>
      </div>
    </Modal>
  );
}
