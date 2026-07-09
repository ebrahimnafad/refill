import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Keyboard, Settings, Package, Clock, Calendar, CheckCircle2,
  TrendingUp, Download, Upload, BarChart3, Printer,
  RefreshCw, Trash2
} from "lucide-react";
import { C } from "../theme/tokens";
import type { AppStore, Prescription } from "../types/prescription";
import { todayISO, formatSAR } from "../engine/helpers";
import { downloadCsv } from "../engine/download";
import { useToast } from "../ui/toast";
import { Ticket, StatTile, Modal, SectionHeader } from "../ui/primitives";
import { QuickActionButton } from "../ui/quick-action-button";
import { SettingsModal } from "../ui/settings-modal";

interface HomeScreenProps {
  store: AppStore;
  queue: Prescription[];
  due: Prescription[];
  scheduled: Prescription[];
  dispensed: Prescription[];
  syncing: boolean;
  syncMsg: string;
  vipCount: number;
  onUrlChange: (url: string) => void;
  onVipUrlChange: (url: string) => void;
  onSync: () => void;
  onPasteSync: (text: string) => void;
  onVipPasteSync: (text: string) => void;
  onExport: () => void;
  onImportClick: () => void;
  onClearAll: () => void;
  onNavigate: (tab: string) => void;
  onSaveSettings: (settings: AppStore) => void;
}

export function HomeScreen({
  store, queue, due, scheduled, dispensed, syncing, syncMsg,
  vipCount, onUrlChange, onVipUrlChange, onSync, onPasteSync, onVipPasteSync, onExport, onImportClick, onClearAll,
  onNavigate, onSaveSettings
}: HomeScreenProps) {
  const [urlDraft, setUrlDraft] = useState(store.sheetUrl);
  const [vipUrlDraft, setVipUrlDraft] = useState(store.vipSheetUrl);
  const [showPaste, setShowPaste] = useState(false);
  const [showVipPaste, setShowVipPaste] = useState(false);
  const [pasteDraft, setPasteDraft] = useState("");
  const [vipPasteDraft, setVipPasteDraft] = useState("");
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const { showToast } = useToast();

  const totalValue = [...queue, ...due, ...scheduled].reduce((s, p) => s + p.netValue, 0);

  return (
    <div className="px-5 pt-9 pb-6">
      {/* Header */}
      <div className="mb-1 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex size-[34px] items-center justify-center rounded-lg bg-paper font-mono font-extrabold text-ink-print">Rx</div>
          <h1 className="m-0 font-mono text-[19px] font-bold tracking-[-0.01em]">REFILL LOG</h1>
        </div>
        <div className="flex gap-1.5">
          <button onClick={() => setShowShortcuts(true)} className="cursor-pointer rounded-md border-none bg-none p-1.5 text-text-muted" aria-label="Keyboard shortcuts">
            <Keyboard size={18} />
          </button>
          <button onClick={() => setShowSettings(true)} className="cursor-pointer rounded-md border-none bg-none p-1.5 text-text-muted" aria-label="Settings">
            <Settings size={18} />
          </button>
        </div>
      </div>
      <p className="mx-0 mt-[2px] mb-[22px] text-[13px] text-text-muted">Scan-driven insurance refill queue · Branch 558</p>

      {/* Stats Grid */}
      <div className="mb-[22px] grid grid-cols-4 gap-2">
        <StatTile label="Queue" value={queue.length} color={C.textPrimary} icon={Package} onClick={() => onNavigate("scan")} />
        <StatTile label="Due" value={due.length} color={C.go} icon={Clock} onClick={() => onNavigate("due")} />
        <StatTile label="Sched." value={scheduled.length} color={C.hold} icon={Calendar} onClick={() => onNavigate("due")} />
        <StatTile label="Closed" value={dispensed.length} color={C.stop} icon={CheckCircle2} />
      </div>

      {/* Value Summary */}
      {totalValue > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 flex items-center justify-between rounded-[10px] border border-panel-border bg-panel px-4 py-3"
        >
          <div className="flex items-center gap-2">
            <TrendingUp size={16} color={C.go} />
            <span className="text-xs text-text-muted">Active queue value</span>
          </div>
          <span className="font-mono text-base font-extrabold text-go">{formatSAR(totalValue)}</span>
        </motion.div>
      )}

        {/* Sync Ticket */}
      <Ticket accent={C.go}>
        <label className="font-mono text-[10px] font-extrabold tracking-[0.12em] text-paper-muted">GOOGLE SHEET · CSV LINK</label>
        <div className="mt-1.5">
          <input
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onBlur={() => onUrlChange(urlDraft)}
            placeholder="https://docs.google.com/.../pub?output=csv"
            className="box-border w-full rounded-md border border-paper-edge bg-white px-[10px] py-[9px] font-mono text-[12.5px] text-ink-print" />
        </div>

        <div className="mt-3">
          <label className="font-mono text-[10px] font-extrabold tracking-[0.12em] text-paper-muted">VIP APPROVED RXs · CSV LINK</label>
          <div className="mt-1.5">
            <input
              value={vipUrlDraft}
              onChange={(e) => setVipUrlDraft(e.target.value)}
              onBlur={() => onVipUrlChange(vipUrlDraft)}
              placeholder="https://docs.google.com/.../pub?output=csv"
              className="box-border w-full rounded-md border border-paper-edge bg-white px-[10px] py-[9px] font-mono text-[12.5px] text-ink-print" />
          </div>
        </div>

        {vipCount > 0 && (
          <p className="mt-2 font-sans text-[11.5px] text-paper-muted">{vipCount} VIP record{vipCount === 1 ? "" : "s"} in store</p>
        )}

        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={onSync}
          disabled={syncing}
          className="mt-3 flex w-full items-center justify-center gap-2 border-none font-sans font-bold text-[#0F1A18]" style={{ background: syncing ? C.paperEdge : C.go, borderRadius: 8, padding: "12px 0", cursor: syncing ? "default" : "pointer" }}
        >
          <RefreshCw size={17} className={syncing ? "animate-spin" : ""} />
          {syncing ? "Syncing…" : "Sync new records"}
        </motion.button>
        {syncMsg && <p className="mt-2 font-sans text-[11.5px] text-paper-muted">{syncMsg}</p>}
        {store.lastSync && <p className="mt-0.5 font-mono text-[10.5px] text-paper-muted">LAST SYNC {new Date(store.lastSync).toLocaleString()}</p>}

        <button onClick={() => setShowPaste((s) => !s)} className="mt-[10px] w-full cursor-pointer border-none bg-none font-sans text-[11.5px] text-paper-muted underline">
          {showPaste ? "Hide paste-CSV option" : "Link blocked? Paste CSV instead"}
        </button>
        <AnimatePresence>
          {showPaste && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-2">
                <p className="mx-0 mt-0 mb-1.5 text-[11px] text-paper-muted">Open the CSV link, select all, copy, paste raw text below.</p>
                <textarea value={pasteDraft} onChange={(e) => setPasteDraft(e.target.value)} rows={4} placeholder="Location,Machine Code,Receipt Number,..." className="box-border w-full rounded-md border border-paper-edge bg-white px-[10px] py-2 font-mono text-[11px] text-ink-print" />
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => { onPasteSync(pasteDraft); setPasteDraft(""); setShowPaste(false); }}
                  className="mt-2 w-full cursor-pointer rounded-md border-none bg-ink-print py-[10px] font-bold text-paper">
                  Sync from pasted CSV
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <button onClick={() => setShowVipPaste((s) => !s)} className="mt-[10px] w-full cursor-pointer border-none bg-none font-sans text-[11.5px] text-paper-muted underline">
          {showVipPaste ? "Hide VIP paste option" : "VIP link blocked? Paste VIP CSV instead"}
        </button>
        <AnimatePresence>
          {showVipPaste && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-2">
                <p className="mx-0 mt-0 mb-1.5 text-[11px] text-paper-muted">Open the VIP CSV link, select all, copy, paste raw text below.</p>
                <textarea value={vipPasteDraft} onChange={(e) => setVipPasteDraft(e.target.value)} rows={4} placeholder="Branch,Generic name,Patient National Id,..." className="box-border w-full rounded-md border border-paper-edge bg-white px-[10px] py-2 font-mono text-[11px] text-ink-print" />
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => { onVipPasteSync(vipPasteDraft); setVipPasteDraft(""); setShowVipPaste(false); }}
                  className="mt-2 w-full cursor-pointer rounded-md border-none bg-ink-print py-[10px] font-bold text-paper">
                  Sync from pasted VIP CSV
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Ticket>

      <div className="h-[14px]" />

      {/* Quick Actions */}
      <div className="mb-4 rounded-[12px] border border-panel-border bg-panel p-4">
        <SectionHeader margin="0 0 10px">QUICK ACTIONS</SectionHeader>
        <div className="grid grid-cols-2 gap-2">
          <QuickActionButton icon={Download} label="Export JSON" onClick={onExport} />
          <QuickActionButton icon={Upload} label="Import JSON" onClick={onImportClick} />
          <QuickActionButton icon={BarChart3} label="Export CSV" onClick={() => {
            const all = Object.values(store.prescriptions);
            if (!all.length) { showToast("No data to export", "error"); return; }
            const headers = ["ID", "Reference", "Name", "Phone", "Descriptions", "Net Value", "Status", "Due Date"];
            const rows = all.map(p => [p.insuranceApproval, p.membershipId, p.loyaltyName, p.loyaltyPhone, p.descriptions.join("; "), p.netValue.toFixed(2), p.status, p.dueDate || ""]);
            downloadCsv(headers, rows, `rx-export-${todayISO()}.csv`);
            showToast("CSV exported");
          }} />
          <QuickActionButton icon={BarChart3} label="Export VIP CSV" onClick={() => {
            const all = Object.values(store.prescriptions).filter(p => p.source === "vip");
            if (!all.length) { showToast("No VIP data to export", "error"); return; }
            const headers = ["ID", "Reference", "Name", "Phone", "Descriptions", "Net Value", "Status", "Due Date"];
            const rows = all.map(p => [p.insuranceApproval, p.membershipId, p.loyaltyName, p.loyaltyPhone, p.descriptions.join("; "), p.netValue.toFixed(2), p.status, p.dueDate || ""]);
            downloadCsv(headers, rows, `rx-vip-export-${todayISO()}.csv`);
            showToast("VIP CSV exported");
          }} />
          <QuickActionButton icon={Printer} label="Print Summary" onClick={() => {
            const w = window.open("", "_blank");
            if (!w) return;
            const all = Object.values(store.prescriptions);
            w.document.write(`<html><head><title>RX Summary ${todayISO()}</title><style>body{font-family:monospace;padding:20px;}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:6px;text-align:left}th{background:#f0f0f0}</style></head><body><h2>RX Tracker Summary - ${todayISO()}</h2><p>Queue: ${queue.length} | Due: ${due.length} | Scheduled: ${scheduled.length} | Closed: ${dispensed.length}</p><table><tr><th>Name</th><th>Reference</th><th>Status</th><th>Value</th><th>Due Date</th></tr>${all.map(p => `<tr><td>${p.loyaltyName}</td><td>${p.membershipId}</td><td>${p.status}</td><td>${p.netValue.toFixed(2)}</td><td>${p.dueDate || "-"}</td></tr>`).join("")}</table></body></html>`);
            w.document.close();
            w.print();
          }} />
        </div>
      </div>

      {/* Danger Zone */}
      <div className="rounded-[12px] border border-panel-border bg-panel p-4">
        <SectionHeader color={C.urgent} margin="0 0 10px">DANGER ZONE</SectionHeader>
        <button onClick={onClearAll} className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg py-[10px] text-[12.5px] font-bold" style={{ background: "rgba(193,68,58,0.1)", border: `1px solid ${C.urgent}`, color: C.urgent }}>
          <Trash2 size={14} /> Erase all local data
        </button>
      </div>

      <p className="mt-[18px] text-[11px] leading-normal text-[#555E6E]">
        Data is stored locally in this browser only. Barcodes depend on your scanner reading the phone display — raise brightness if scans are inconsistent.
      </p>

      {/* Keyboard Shortcuts Modal */}
      <AnimatePresence>
        {showShortcuts && (
          <Modal onClose={() => setShowShortcuts(false)} title="Keyboard Shortcuts">
            <div className="grid gap-2">
              {[
                ["1 / 2 / 3 / 4", "Switch tabs (Home, Scan, Due, Log)"],
                ["/", "Focus search"],
                ["Esc", "Close modal / Clear search"],
                ["Space", "Scan next barcode step"],
                ["↓", "Mark approved (due today)"],
                ["↑", "Mark dispensed"],
                ["R", "Reschedule"],
                ["U", "Undo last action"],
                ["Ctrl+E", "Export data"],
                ["Ctrl+S", "Sync from sheet"],
                ["?", "Show this help"],
              ].map(([key, desc]) => (
                <div key={key} className="flex items-center gap-3">
                  <kbd className="min-w-[80px] rounded-[5px] border border-panel-border bg-ink px-2 py-[3px] text-center font-mono text-[11px] font-bold text-go">{key}</kbd>
                  <span className="text-[13px] text-text-muted">{desc}</span>
                </div>
              ))}
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <SettingsModal settings={store.settings} onUpdate={(s) => onSaveSettings({ ...store, settings: s })} onClose={() => setShowSettings(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
