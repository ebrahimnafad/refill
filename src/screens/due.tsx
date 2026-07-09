import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ListChecks, Search, X, SortAsc, Phone, Send, Copy, Check,
  XCircle
} from "lucide-react";
import { C } from "../theme/tokens";
import type { Prescription, AppSettings } from "../types/prescription";
import { todayISO, toLocalPhone, toInternationalPhone, appendHistory } from "../engine/helpers";
import { dispatchDispensed } from "../engine/dispatch";
import { useToast } from "../ui/toast";
import { EmptyState } from "../ui/empty-state";
import { Ticket, CutDivider, Pill, Modal, DescriptionChips } from "../ui/primitives";
import { PrescriptionDetail } from "./prescription-detail";

export function DueScreen({ items, onAction, settings }: { items: Prescription[]; onAction: (key: string, patch: Partial<Prescription>) => void; settings: AppSettings }) {
  const today = todayISO();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "due" | "scheduled" | "dispensed">("due");
  const [vipFilter, setVipFilter] = useState(false);
  const [sortBy, setSortBy] = useState<"date" | "value" | "name">("date");
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [detailItem, setDetailItem] = useState<Prescription | null>(null);
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const { showToast } = useToast();

  const sorted = useMemo(() => {
    let filtered = [...items];
    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter((p) =>
        p.loyaltyName.toLowerCase().includes(q) ||
        p.membershipId.includes(q) ||
        p.insuranceApproval.includes(q) ||
        (() => {
          const digits = q.replace(/\D/g, "");
          return digits && (p.loyaltyPhone.includes(digits) || p.loyaltyPhone.includes(digits.replace(/^0+/, "")));
        })() ||
        p.descriptions.some((d) => d.toLowerCase().includes(q))
      );
    }
    if (statusFilter !== "all") {
      filtered = filtered.filter((p) => p.status === statusFilter);
    }
    if (vipFilter) {
      filtered = filtered.filter((p) => p.source === "vip");
    }
    filtered.sort((a, b) => {
      if (sortBy === "date") return (a.dueDate || "").localeCompare(b.dueDate || "");
      if (sortBy === "value") return b.netValue - a.netValue;
      return a.loyaltyName.localeCompare(b.loyaltyName);
    });
    return filtered;
  }, [items, search, statusFilter, vipFilter, sortBy]);

  function waMessage(p: Prescription) {
    const s = settings;
    return `السلام عليكم ورحمة الله وبركاته\n\nحياك الله\n\nوصفة ادوية مرسلة من وصفتي باسم\n${p.loyaltyName}\nجاهزة للتسليم من ${s.pharmacyName} فرع ${s.branchNumber} ${s.branchAddress}\n\n${p.membershipId}\n\n${s.mapsLink}`;
  }

  async function copyPhone(phone: string) {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedPhone(phone);
      showToast("Phone copied to clipboard");
      setTimeout(() => setCopiedPhone(null), 2000);
    } catch {
      showToast("Could not copy", "error");
    }
  }

  if (items.length === 0) {
    return <EmptyState icon={ListChecks} title="No refills found" subtitle="Due, scheduled, and dispensed prescriptions will appear here." />;
  }

  return (
    <div className="px-[18px] pt-[26px]">
      {/* Header */}
      <div className="mb-[14px] flex items-center justify-between">
        <h2 className="m-0 font-mono text-base font-bold">DUE & SCHEDULED</h2>
        <span className="font-mono text-[11px] text-text-muted">{sorted.length} of {items.length}</span>
      </div>

      {/* Search */}
      <div className="relative mb-[10px]">
        <Search size={15} color={C.textMuted} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, member ID, medicine..."
          className="box-border w-full rounded-[10px] border border-panel-border bg-panel px-[12px] py-[10px] pl-9 text-base text-text-primary outline-none" />
        {search && (
          <button onClick={() => setSearch("")} className="absolute top-1/2 right-[10px] -translate-y-1/2 cursor-pointer border-none bg-none p-0.5 text-text-muted">
            <X size={14} />
          </button>
        )}
      </div>

      {/* Filter & Sort */}
      <div className="mb-[14px] flex items-center gap-2">
        <div className="flex flex-1 gap-1">
          {(["all", "due", "scheduled", "dispensed"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className="flex-1 cursor-pointer rounded-md py-1.5 font-mono text-[11px] font-bold uppercase uppercase" style={{ border: "none", background: statusFilter === f ? C.go : C.panel, color: statusFilter === f ? "#0F1A18" : C.textMuted }}
            >
              {f}
            </button>
          ))}
          <button
            onClick={() => setVipFilter((v) => !v)}
            className="cursor-pointer rounded-md px-2.5 py-1.5 font-mono text-[11px] font-bold" style={{ border: "none", background: vipFilter ? C.hold : C.panel, color: vipFilter ? "#241804" : C.textMuted }}
          >
            VIP
          </button>
        </div>
        <div className="relative">
          <button onClick={() => setShowSortMenu((v) => !v)} className="flex cursor-pointer items-center rounded-md border border-panel-border bg-panel px-2 py-1.5 text-text-muted">
            <SortAsc size={14} />
          </button>
          <AnimatePresence>
            {showSortMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute top-[36px] right-0 z-10 min-w-[140px] rounded-lg border border-panel-border bg-panel p-1 shadow-[0_10px_30px_rgba(0,0,0,0.4)]"
              >
                {([
                  { key: "date" as const, label: "Due Date" },
                  { key: "value" as const, label: "Value" },
                  { key: "name" as const, label: "Name" },
                ] as const).map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => { setSortBy(opt.key); setShowSortMenu(false); }}
                    className="w-full cursor-pointer rounded-[5px] px-3 py-2 text-left" style={{ background: sortBy === opt.key ? "rgba(47,158,143,0.15)" : "none", border: "none", color: sortBy === opt.key ? C.go : C.textPrimary, fontWeight: sortBy === opt.key ? 700 : 400 }}
                  >
                    {opt.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Items */}
      <div className="flex flex-col gap-3">
        <AnimatePresence mode="popLayout">
          {sorted.map((p) => {
            const isDue = p.status === "due";
            const overdue = isDue && p.dueDate && p.dueDate < today;
            const pillColor = isDue ? (overdue ? C.urgent : C.go) : p.status === "dispensed" ? C.stop : p.status === "notified" ? C.highlight : C.hold;
            const pillText = isDue ? (overdue ? "OVERDUE" : "DUE TODAY") : p.status === "dispensed" ? "DISPENSED" : p.status === "notified" ? "NOTIFIED" : `SCHEDULED ${p.dueDate}`;
            return (
              <motion.div
                key={p.key}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                <Ticket accent={pillColor}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 cursor-pointer" onClick={() => setDetailItem(p)}>
                      <p className="m-0 truncate font-mono text-[14.5px] font-extrabold text-ink-print">{p.loyaltyName || "NON LOYALTY CUSTOMER"}</p>
                      <p className="mt-0.5 font-mono text-[10.5px] text-paper-muted">{p.membershipId} · {p.loyaltyPhone || "no phone"}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {p.source === "vip" && <Pill color={C.hold}>VIP</Pill>}
                      <Pill color={pillColor}>{pillText}</Pill>
                    </div>
                  </div>

                  <DescriptionChips items={p.descriptions} />

                  <CutDivider />
                  <div className="flex gap-2">
                    {p.loyaltyPhone && (
                      <>
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={() => {
                            onAction(p.key, { status: "notified", notifiedVia: "call", history: appendHistory(p, "notified", "via call") });
                            window.location.href = `tel:${toLocalPhone(p.loyaltyPhone)}`;
                          }}
                          className="flex flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-lg border-none bg-highlight py-[10px] text-sm font-bold text-[#0F1A18]">
                          <Phone size={14} /> Call
                        </motion.button>
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={() => {
                            onAction(p.key, { status: "notified", notifiedVia: "message", history: appendHistory(p, "notified", "via WhatsApp") });
                            window.open(`https://wa.me/${toInternationalPhone(p.loyaltyPhone)}?text=${encodeURIComponent(waMessage(p))}`, "_blank");
                          }}
                          className="flex flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-lg border-none bg-go py-[10px] text-sm font-bold text-[#0F1A18]">
                          <Send size={14} /> WhatsApp
                        </motion.button>
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={() => copyPhone(p.loyaltyPhone)}
                          className="flex cursor-pointer items-center justify-center rounded-lg border-none bg-paper-edge px-3 py-[10px] text-ink-print"
                          title="Copy phone number"
                        >
                          {copiedPhone === p.loyaltyPhone ? <Check size={14} color={C.go} /> : <Copy size={14} />}
                        </motion.button>
                      </>
                    )}
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => dispatchDispensed(p, onAction, showToast)}
                      title="Mark as dispensed"
                      className="flex cursor-pointer items-center justify-center rounded-lg border-none px-3 py-[10px] text-ink-print" style={{ background: "rgba(33,30,25,0.08)" }}
                    >
                      <XCircle size={15} />
                    </motion.button>
                  </div>
                </Ticket>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {sorted.length === 0 && (
                      <div className="py-[40px] text-center text-sm text-text-muted">No matches for your search.</div>
      )}

      <div className="h-3" />

      {/* Detail Modal */}
      <AnimatePresence>
        {detailItem && (
          <Modal onClose={() => setDetailItem(null)} title="Prescription Details">
            <PrescriptionDetail p={detailItem} onClose={() => setDetailItem(null)} onAction={onAction} />
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}
