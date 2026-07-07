import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { C, MONO } from "../theme/tokens";

export function Perforation({ holeCount = 14 }) {
  return (
    <div className="relative top-1.5 z-[2] flex justify-between px-[10px]">
      {Array.from({ length: holeCount }).map((_, i) => (
        <span key={i} className="block size-[7px] shrink-0 rounded-full bg-ink" />
      ))}
    </div>
  );
}

export function Ticket({ children, style, accent }: { children: React.ReactNode; style?: React.CSSProperties; accent?: string }) {
  return (
    <div className="relative" style={style}>
      <Perforation />
      <div className="rounded bg-paper px-4 pt-[18px] pb-4 shadow-[0_14px_30px_-12px_rgba(0,0,0,0.55)]" style={{ borderTop: accent ? `3px solid ${accent}` : "none" }}>
        {children}
      </div>
    </div>
  );
}

export function CutDivider({ label }: { label?: string }) {
  return (
    <div className="my-[10px] flex items-center gap-2">
      <div className="flex-1 border-t-[1.5px] border-dashed border-cut-line" />
      {label && <span className="font-mono text-[10px] font-bold tracking-[0.15em] text-paper-muted">{label}</span>}
      <div className="flex-1 border-t-[1.5px] border-dashed border-cut-line" />
    </div>
  );
}

export function Pill({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="rounded-full px-[9px] py-1 font-mono text-[10px] font-extrabold tracking-wider whitespace-nowrap text-ink" style={{ background: color }}>
      {children}
    </span>
  );
}

export function StatTile({ label, value, color, icon: Icon, onClick }: { label: string; value: number; color: string; icon?: React.ComponentType<{ size?: number; color?: string; style?: React.CSSProperties }>; onClick?: () => void }) {
  return (
    <motion.button
      whileTap={onClick ? { scale: 0.96 } : undefined}
      onClick={onClick}
      className="flex flex-col items-center rounded-[10px] border border-panel-border bg-panel py-[10px]" style={{ cursor: onClick ? "pointer" : "default", borderTop: `3px solid ${color}` }}
    >
      {Icon && <Icon size={14} color={color} style={{ marginBottom: 2 }} />}
      <span className="font-mono text-[19px] font-extrabold" style={{ color }}>{value}</span>
      <span className="mt-0.5 text-[9.5px] font-bold tracking-[0.08em] text-text-muted">{label.toUpperCase()}</span>
    </motion.button>
  );
}

export function ActionButton({ icon: Icon, label, sub, color, onClick }: { icon: React.ComponentType<{ size?: number; color?: string }>; label: string; sub: string; color: string; onClick: () => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="flex cursor-pointer flex-col items-center gap-1 rounded-[10px] border-none py-3 text-[#14181F]" style={{ background: color }}
    >
      <Icon size={17} />
      <span className="text-[11.5px] font-extrabold">{label}</span>
      <span className="text-[9.5px] opacity-75">{sub}</span>
    </motion.button>
  );
}

export function SectionHeader({ children, color, margin }: { children: React.ReactNode; color?: string; margin?: string }) {
  return (
    <p className="font-mono text-[10px] font-extrabold tracking-[0.12em]" style={{ color: color ?? C.textMuted, margin: margin ?? "0 0 8px" }}>{children}</p>
  );
}

export function DescriptionChips({ items, marginTop }: { items: string[]; marginTop?: number }) {
  return (
    <div className="flex flex-wrap gap-1.5" style={{ marginTop: marginTop ?? 8 }}>
      {items.map((d, i) => (
        <span key={i} className="rounded px-[7px] py-1 font-sans text-[10.5px] text-ink-print" style={{ background: "rgba(33,30,25,0.08)" }}>{d}</span>
      ))}
    </div>
  );
}

export function FormField({ label, value, onChange, placeholder, labelColor, inputBg, inputBorder, inputColor, inputPadding, inputFont, marginBottom }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  labelColor?: string;
  inputBg?: string;
  inputBorder?: string;
  inputColor?: string;
  inputPadding?: string;
  inputFont?: string;
  marginBottom?: number;
}) {
  return (
    <div style={{ marginBottom }}>
      <label className="mb-1 block font-mono text-[10px] font-extrabold tracking-[0.12em]" style={{ color: labelColor ?? C.textMuted }}>{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="box-border w-full rounded-md text-base" style={{ background: inputBg ?? C.ink, border: `1px solid ${inputBorder ?? C.panelBorder}`, padding: inputPadding ?? "8px 10px", color: inputColor ?? C.textPrimary, fontFamily: inputFont ?? MONO }}
      />
    </div>
  );
}

export function Modal({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[80] flex items-end bg-black/70"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="max-h-[85vh] w-full overflow-y-auto rounded-[20px_20px_0_0] border border-panel-border bg-panel px-5 pt-6 pb-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h3 className="m-0 font-mono text-base font-bold">{title}</h3>
          <button onClick={onClose} className="cursor-pointer border-none bg-none p-1 text-text-muted">
            <X size={20} />
          </button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}
