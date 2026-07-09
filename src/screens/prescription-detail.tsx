import { useState } from "react";
import { motion } from "framer-motion";
import { Clock, Save } from "lucide-react";
import { C } from "../theme/tokens";
import type { Prescription } from "../types/prescription";
import { todayISO, isPlaceholder, appendHistory, formatSAR, digitsOnly } from "../engine/helpers";
import { dispatchDispensed } from "../engine/dispatch";
import { SFX } from "../engine/sound";
import { encodeBarcode, BarcodeSVG } from "../engine/barcode";
import { useToast } from "../ui/toast";
import { Pill, FormField, SectionHeader } from "../ui/primitives";

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-b-panel-border py-1">
      <span className="text-[11px] text-text-muted">{label}</span>
      <span className="text-right font-mono text-xs text-text-primary">{value}</span>
    </div>
  );
}

export function PrescriptionDetail({ p, onClose, onAction }: { p: Prescription; onClose: () => void; onAction: (key: string, patch: Partial<Prescription>) => void }) {
  const [notes, setNotes] = useState(p.notes || "");
  const [detailName, setDetailName] = useState(p.loyaltyName);
  const [detailPhone, setDetailPhone] = useState(p.loyaltyPhone);
  const [detailChanged, setDetailChanged] = useState(false);
  const { showToast } = useToast();
  const today = todayISO();
  const isDue = p.status === "due";
  const overdue = isDue && p.dueDate && p.dueDate < today;
  const needsInfo = isPlaceholder(p);

  const onNameChange = (v: string) => { setDetailName(v); setDetailChanged(true); };
  const onPhoneChange = (v: string) => { setDetailPhone(digitsOnly(v)); setDetailChanged(true); };

  return (
    <div className="flex flex-col gap-4">
      {/* Status */}
      <div className="flex flex-wrap gap-2">
        <Pill color={isDue ? (overdue ? C.urgent : C.go) : p.status === "scheduled" ? C.hold : p.status === "dispensed" ? C.stop : p.status === "notified" ? C.highlight : C.textMuted}>
          {p.status === "notified" && p.notifiedVia ? `NOTIFIED VIA ${p.notifiedVia.toUpperCase()}` : p.status.toUpperCase()}
        </Pill>
        {p.source === "vip" && <Pill color={C.hold}>VIP</Pill>}
        {p.dueDate && <Pill color={C.paperEdge}>{p.dueDate}</Pill>}
        <Pill color={C.highlight}>{formatSAR(p.netValue)}</Pill>
      </div>

      {/* Info */}
      <div className="grid gap-2">
        {needsInfo ? (
          <>
            <div className="mb-1 flex items-center gap-2">
              <Pill color={C.urgent}>MISSING INFO</Pill>
              <span className="text-[11px] text-text-muted">Enter correct patient details</span>
            </div>
            <FormField label="NAME" value={detailName} onChange={onNameChange} placeholder="Patient name" />
            <FormField label="PHONE" value={detailPhone} onChange={onPhoneChange} placeholder="Phone number" />
          </>
        ) : (
          <InfoRow label="Name" value={p.loyaltyName} />
        )}
        <InfoRow label="Reference" value={p.membershipId} />
        <InfoRow label="ID" value={p.insuranceApproval} />
        {!needsInfo && <InfoRow label="Phone" value={p.loyaltyPhone || "—"} />}
        <InfoRow label="First Seen" value={p.firstSeenDate} />
        <InfoRow label="Medicines" value={p.descriptions.join(", ")} />
      </div>

      {/* Barcodes */}
      <div>
        <SectionHeader>BARCODES</SectionHeader>
        <div className="rounded-md bg-paper p-2">
          <p className="m-0 mb-1.5 font-mono text-[10px] text-paper-muted">ID</p>
          <BarcodeSVG encoded={encodeBarcode(p.insuranceApproval)} height={60} />
        </div>
        <div className="h-2" />
        <div className="rounded-md bg-paper p-2">
          <p className="m-0 mb-1.5 font-mono text-[10px] text-paper-muted">REFERENCE</p>
          <BarcodeSVG encoded={encodeBarcode(p.membershipId)} height={60} />
        </div>
      </div>

      {/* Notes */}
      <div>
        <SectionHeader>NOTES</SectionHeader>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Add notes about this prescription..."
          className="box-border w-full rounded-lg border border-panel-border bg-ink px-3 py-[10px] text-base text-text-primary" />
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            const patch: Partial<Prescription> = { notes };
            if (detailChanged) {
              patch.loyaltyName = detailName.trim();
              patch.loyaltyPhone = detailPhone.trim();
              patch.history = appendHistory(p, "info-updated", `Name: ${detailName.trim()}, Phone: ${detailPhone.trim()}`);
            }
            onAction(p.key, patch);
            showToast(detailChanged ? "Patient info & notes saved" : "Notes saved");
            setDetailChanged(false);
          }}
          className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border-none py-[10px] font-bold text-[#0F1A18]" style={{ background: detailChanged ? C.highlight : C.go }}
        >
          <Save size={14} /> {detailChanged ? "Save Patient Info & Notes" : "Save Notes"}
        </motion.button>
      </div>

      {/* History */}
      {p.history && p.history.length > 0 && (
        <div>
          <SectionHeader>ACTIVITY HISTORY</SectionHeader>
          <div className="flex flex-col gap-1.5">
            {p.history.map((h, i) => (
              <div key={i} className="flex items-center gap-2 rounded-md bg-ink px-2 py-1.5">
                <Clock size={12} color={C.textMuted} />
                <span className="text-[11px] text-text-muted">{new Date(h.timestamp).toLocaleString()}</span>
                <span className="text-[11px] font-semibold">{h.action}</span>
                {h.details && <span className="text-[10px] text-paper-muted">{h.details}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="grid grid-cols-2 gap-2">
        {p.status !== "queue" && (
          <motion.button whileTap={{ scale: 0.97 }} onClick={() => { SFX.play("pop"); onAction(p.key, { status: "queue", dueDate: undefined }); showToast("Returned to queue"); onClose(); }} className="cursor-pointer rounded-lg border border-panel-border bg-panel py-[10px] font-bold text-text-primary">
            Return to Queue
          </motion.button>
        )}
        {p.status !== "dispensed" && (
          <motion.button whileTap={{ scale: 0.97 }} onClick={() => { dispatchDispensed(p, onAction, showToast); onClose(); }} className="cursor-pointer rounded-lg border-none bg-stop py-[10px] font-bold text-white">
            Mark Dispensed
          </motion.button>
        )}
      </div>
    </div>
  );
}
