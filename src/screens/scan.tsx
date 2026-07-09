import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ScanLine, CheckCircle2, ArrowDown, ArrowUp, Hand, Eye, EyeOff, SkipForward } from "lucide-react";
import { C, SANS, prefersReducedMotion } from "../theme/tokens";
import type { Prescription } from "../types/prescription";
import { todayISO, isPlaceholder, appendHistory, formatSAR, digitsOnly } from "../engine/helpers";
import { dispatchDispensed } from "../engine/dispatch";
import { SFX } from "../engine/sound";
import { encodeBarcode, BarcodeSVG } from "../engine/barcode";
import { triggerConfetti } from "../ui/confetti";
import { useToast } from "../ui/toast";
import { EmptyState } from "../ui/empty-state";
import { Ticket, CutDivider, Pill, ActionButton, Modal, FormField, DescriptionChips } from "../ui/primitives";

function GestureHint({ icon: Icon, label, color }: { icon: React.ComponentType<{ size?: number; color?: string }>; label: string; color: string }) {
  return (
    <div className="flex items-center gap-1 font-mono text-[10px]" style={{ color }}>
      <Icon size={10} /> {label}
    </div>
  );
}

export function ScanScreen({ queue, onAction }: { queue: Prescription[]; onAction: (key: string, patch: Partial<Prescription>) => void }) {
  const [phase, setPhase] = useState<"insurance" | "membership">("insurance");
  const [tear, setTear] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateDraft, setDateDraft] = useState("");
  const [peek, setPeek] = useState(false);
  const [barcodeFullscreen, setBarcodeFullscreen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [skippedKeys, setSkippedKeys] = useState<string[]>([]);
  const touchStart = useRef<number | null>(null);
  const lastTap = useRef(0);
  const reduced = prefersReducedMotion();
  const { showToast } = useToast();

  const activeQueue = queue.filter(p => !skippedKeys.includes(p.key));
  const current = activeQueue[0];
  const needsInfo = current && isPlaceholder(current);
  useEffect(() => { if (!current) return; setPhase("insurance"); setTear(null); setPeek(false); setBarcodeFullscreen(false); setEditName(current.loyaltyName || ""); setEditPhone(current.loyaltyPhone); }, [current?.key]); // eslint-disable-line react-hooks/set-state-in-effect

  if (!current) {
    if (skippedKeys.length > 0) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-[18px]">
          <CheckCircle2 size={40} color={C.hold} />
          <p className="font-mono text-base font-bold text-text-primary">All items skipped</p>
          <p className="text-center text-[13px] text-text-muted">{skippedKeys.length} prescription{skippedKeys.length === 1 ? "" : "s"} sent to end of queue.</p>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => { setSkippedKeys([]); showToast("Queue reset"); }}
            className="cursor-pointer rounded-lg border-none bg-go px-6 py-3 font-bold text-[#0F1A18]">
            Reset queue
          </motion.button>
        </div>
      );
    }
    return <EmptyState icon={CheckCircle2} title="Queue is empty" subtitle="All prescriptions have been processed. Sync from Home to pull in new records." action={{ label: "Go to Home", onClick: () => {} }} />;
  }

  function runTear(direction: string, commit: () => void) {
    if (reduced) { commit(); return; }
    setTear(direction);
    setTimeout(commit, 260);
  }
  function markDue() {
    SFX.play("success");
    runTear("down", () => {
      onAction(current.key, { status: "due", dueDate: todayISO(), history: appendHistory(current, "marked-due", `Due date set to ${todayISO()}`) });
      showToast(`${current.loyaltyName} marked as due`, "success");
    });
  }
  function markDispensed() {
    runTear("up", () => {
      dispatchDispensed(current, onAction, showToast);
      if (queue.length === 1) {
        setTimeout(() => { SFX.celebration(); triggerConfetti(); showToast("Queue complete!", "success"); }, 300);
      }
    });
  }
  function openReschedule() {
    SFX.play("click");
    const d = new Date(); d.setDate(d.getDate() + 1);
    setDateDraft(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
    setShowDatePicker(true);
  }
  function confirmReschedule() {
    setShowDatePicker(false);
    SFX.play("pop");
    runTear("reject", () => {
      onAction(current.key, { status: "scheduled", dueDate: dateDraft, history: appendHistory(current, "rescheduled", `Due date set to ${dateDraft}`) });
      showToast(`${current.loyaltyName} rescheduled to ${dateDraft}`, "info");
    });
  }
  function onTouchStart(e: React.TouchEvent) { touchStart.current = e.touches[0].clientY; }
  function onTouchEnd(e: React.TouchEvent) {
    if (touchStart.current === null) return;
    const delta = e.changedTouches[0].clientY - touchStart.current;
    touchStart.current = null;
    if (Math.abs(delta) < 55) return;
    if (delta > 0) markDue(); else markDispensed();
  }
  function onTap() {
    const now = Date.now();
    if (now - lastTap.current < 300) openReschedule();
    lastTap.current = now;
  }

  const tearTransform = tear === "down" ? "translateY(130%) rotate(8deg)" : tear === "up" ? "translateY(-130%) rotate(-8deg)" : tear === "reject" ? "scale(0.9)" : "translateY(0) rotate(0deg)";
  const tearOpacity = tear ? 0 : 1;

  return (
    <div className="px-[18px] pt-[26px]">
      {/* Header */}
      <div className="mb-[14px] flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-mono text-[12.5px] text-text-muted">
          <ScanLine size={14} /> {skippedKeys.length > 0 ? `${activeQueue.length} / ${queue.length}` : queue.length} IN QUEUE
        </div>
        <div className="flex items-center gap-2">
           <span className="font-mono text-[11px] text-paper-muted">{formatSAR(current.netValue)}</span>
          {queue.length > 1 && (
            <button onClick={() => setPeek((v) => !v)} className="cursor-pointer rounded-md border border-panel-border bg-panel px-2 py-1 font-mono text-[10px] text-text-muted">
              {peek ? <EyeOff size={12} /> : <Eye size={12} />} {peek ? "Hide" : "Peek"}
            </button>
          )}
        </div>
      </div>

      {/* Ghost stack peeking behind */}
      <div className="relative h-0">
        {activeQueue.length > 1 && (
          <motion.div
            onClick={() => setPeek((v) => !v)}
            className="absolute inset-x-2 -top-1.5 flex h-10 cursor-pointer items-end justify-center rounded bg-paper-edge pb-1 opacity-[0.55]"
            animate={{ rotate: peek ? 0 : -2 }}
          >
            <AnimatePresence>
              {peek && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="font-mono text-[10px] font-bold text-paper-muted">
                  NEXT · {activeQueue[1].loyaltyName} · {formatSAR(activeQueue[1].netValue)}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        )}
        {activeQueue.length > 2 && <div className="absolute inset-x-[14px] -top-[10px] h-10 rotate-[2deg] rounded bg-paper-edge opacity-[0.35]" />}
      </div>

      {/* Main ticket */}
      <motion.div
        style={{ transform: tearTransform, opacity: tearOpacity, transition: reduced ? "none" : "transform 260ms cubic-bezier(.4,0,.2,1), opacity 260ms", position: "relative", zIndex: 1 }}
      >
        <Ticket accent={phase === "insurance" ? C.go : C.hold}>
          {/* Patient info */}
          {needsInfo ? (
            <div>
              <div className="mb-[10px] flex items-center gap-2">
                <Pill color={C.urgent}>MISSING INFO</Pill>
                <span className="font-mono text-[10px] text-paper-muted">Enter patient details to continue</span>
              </div>
              <FormField label="PATIENT NAME" value={editName} onChange={setEditName} placeholder="e.g. Ahmed Al-Mansour" labelColor={C.paperMuted} inputBg="#fff" inputBorder={C.paperEdge} inputColor={C.inkPrint} inputPadding="9px 10px" inputFont={SANS} marginBottom={8} />
              <FormField label="PHONE NUMBER" value={editPhone} onChange={(v) => setEditPhone(digitsOnly(v))} placeholder="e.g. 966501234567" labelColor={C.paperMuted} inputBg="#fff" inputBorder={C.paperEdge} inputColor={C.inkPrint} inputPadding="9px 10px" marginBottom={10} />
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  if (!editName.trim()) { showToast("Please enter a name", "error"); return; }
                  if (!editPhone.trim()) { showToast("Please enter a phone number", "error"); return; }
                  onAction(current.key, { loyaltyName: editName.trim(), loyaltyPhone: editPhone.trim(), history: appendHistory(current, "info-updated", `Name: ${editName.trim()}, Phone: ${editPhone.trim()}`) });
                  showToast("Patient info saved", "success");
                  SFX.play("success");
                }}
                className="w-full cursor-pointer rounded-lg border-none bg-highlight py-[10px] font-sans font-bold text-[#0F1A18]">
                Save & Continue
              </motion.button>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between">
                <div className="min-w-0 flex-1">
                  <p className="m-0 truncate font-mono text-[15.5px] font-extrabold text-ink-print">{current.loyaltyName || "NON LOYALTY CUSTOMER"}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-paper-muted">ID {current.insuranceApproval}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {current.source === "vip" && <Pill color={C.hold}>VIP</Pill>}
                  <span className="font-mono text-xs font-extrabold text-go">{formatSAR(current.netValue)}</span>
                </div>
              </div>

              <DescriptionChips items={current.descriptions} />
            </>
          )}

          {phase === "insurance" ? (
            <>
              <CutDivider label="STEP 1 · ID" />
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => { SFX.play("click"); setPhase("membership"); }}
                className="w-full cursor-pointer border-none bg-none p-0">
                <BarcodeSVG encoded={encodeBarcode(current.insuranceApproval)} />
              </motion.button>
              <p className="mt-[10px] text-center text-[11.5px] text-paper-muted">
                Tap the barcode after scanning to continue · or press <kbd className="font-mono text-[10px]" style={{ background: "rgba(33,30,25,0.08)", padding: "1px 5px", borderRadius: 3 }}>Space</kbd>
              </p>
            </>
          ) : (
            <div className="touch-none" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onClick={onTap}>
              <CutDivider label="STEP 2 · REFERENCE" />
              <BarcodeSVG encoded={encodeBarcode(current.membershipId)} height={barcodeFullscreen ? 140 : 84} fullscreen={barcodeFullscreen} onToggleFullscreen={() => setBarcodeFullscreen((v) => !v)} />
              <p className="mt-[10px] text-center text-[11.5px] text-paper-muted">
                Swipe ↓ approved · Swipe ↑ dispensed · Double-tap reschedule
              </p>
            </div>
          )}
        </Ticket>
      </motion.div>

      {/* Action buttons */}
      {phase === "membership" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-0 mt-4 mb-5 grid grid-cols-4 gap-2">
          <ActionButton icon={ArrowDown} label="Approved" sub="Due today" color={C.go} onClick={markDue} />
          <ActionButton icon={ArrowUp} label="Dispensed" sub="Close" color={C.stop} onClick={markDispensed} />
          <ActionButton icon={Hand} label="Rejected" sub="Reschedule" color={C.hold} onClick={openReschedule} />
          <ActionButton icon={SkipForward} label="Skip" sub="Later" color={C.textMuted} onClick={() => { SFX.play("click"); setSkippedKeys((k) => [...k, current.key]); showToast(`${current.loyaltyName} moved to end`); }} />
        </motion.div>
      )}

      {/* Gesture hint */}
      {phase === "membership" && (
        <div className="mb-5 flex justify-center gap-4">
          <GestureHint icon={ArrowDown} label="Swipe down" color={C.go} />
          <GestureHint icon={Hand} label="Double tap" color={C.hold} />
          <GestureHint icon={ArrowUp} label="Swipe up" color={C.stop} />
        </div>
      )}

      {/* Date Picker Modal */}
      <AnimatePresence>
        {showDatePicker && (
          <Modal onClose={() => setShowDatePicker(false)} title="Reschedule Refill">
            <p className="m-0 mb-4 text-[13px] text-text-muted">Set the due date returned by the POS system.</p>
            <input
              type="date"
              value={dateDraft}
              onChange={(e) => setDateDraft(e.target.value)}
              className="mb-4 box-border w-full rounded-lg border border-panel-border bg-ink px-[14px] py-3 text-sm text-text-primary" />
            <div className="flex gap-2">
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setShowDatePicker(false)} className="flex-1 cursor-pointer rounded-lg border border-panel-border bg-panel py-3 font-bold text-text-primary">
                Cancel
              </motion.button>
              <motion.button whileTap={{ scale: 0.97 }} onClick={confirmReschedule} className="flex-[2] cursor-pointer rounded-lg border-none bg-hold py-3 font-bold text-[#241804]">
                Confirm Date
              </motion.button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}
