import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Papa from "papaparse";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import {
  ScanLine, Send, Upload, Download, ArrowDown, ArrowUp, Hand,
  Calendar, CheckCircle2, XCircle, Home, ListChecks, Trash2,
  RefreshCw, Search, Settings, Bell,
  Clock, Package, TrendingUp, SortAsc,
  Printer, Maximize2, Minimize2, WifiOff,
  Keyboard, Copy, Check, AlertTriangle, X,
  Save, BarChart3, Zap, Eye, EyeOff, Undo2, Phone
} from "lucide-react";

/* ==================================================================== */
/*  DESIGN TOKENS — thermal-label / pharmacy-counter system              */
/* ==================================================================== */
const C = {
  ink: "#12161C",
  panel: "#1B212B",
  panelBorder: "#2A313D",
  paper: "#EEE8D9",
  paperEdge: "#DFD6BF",
  inkPrint: "#211E19",
  paperMuted: "#6B6153",
  cutLine: "#B9AF98",
  textPrimary: "#F3F1EA",
  textMuted: "#8B93A0",
  go: "#2F9E8F",
  hold: "#D98E3B",
  stop: "#8A7F91",
  urgent: "#C1443A",
  highlight: "#4ECDC4",
};

const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* ==================================================================== */
/*  Sound Engine — Web Audio API beeps                                   */
/* ==================================================================== */
class SoundEngine {
  private ctx: AudioContext | null = null;
  enabled = true;

  private getCtx() {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }

  play(type: "success" | "error" | "click" | "swipe" | "pop" | "complete") {
    if (!this.enabled || prefersReducedMotion()) return;
    try {
      const ctx = this.getCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const map = {
        success: { f: 880, d: 0.12, t: "sine" },
        error: { f: 220, d: 0.25, t: "sawtooth" },
        click: { f: 1200, d: 0.04, t: "sine" },
        swipe: { f: 600, d: 0.15, t: "sine" },
        pop: { f: 440, d: 0.08, t: "sine" },
        complete: { f: 1320, d: 0.2, t: "sine" },
      };
      const s = map[type];
      osc.type = s.t as OscillatorType;
      osc.frequency.setValueAtTime(s.f, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + s.d);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + s.d);
    } catch (e) {}
  }

  celebration() {
    if (!this.enabled) return;
    ["success", "complete", "success"].forEach((t, i) =>
      setTimeout(() => this.play(t as any), i * 120)
    );
  }
}
const SFX = new SoundEngine();

/* ==================================================================== */
/*  Code 128 (subset B) barcode encoder                                  */
/* ==================================================================== */
const C128_WIDTHS = [
  "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
  "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
  "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
  "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
  "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
  "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
  "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
  "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
  "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
  "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
  "114131","311141","411131","211412","211214","211232","233111",
];
const START_B = 104;
const STOP = 106;

function sanitizeForBarcode(raw: any) {
  const str = String(raw ?? "").trim();
  let out = "";
  for (const ch of str) {
    const code = ch.charCodeAt(0);
    out += code >= 32 && code <= 126 ? ch : "";
  }
  return out || "0";
}
function code128Symbols(text: string) {
  const clean = sanitizeForBarcode(text);
  const values = clean.split("").map((c) => c.charCodeAt(0) - 32);
  let checksum = START_B;
  values.forEach((v, i) => (checksum += v * (i + 1)));
  const check = checksum % 103;
  return [START_B, ...values, check, STOP];
}
function buildBars(text: string) {
  const symbols = code128Symbols(text);
  const bars: { isBar: boolean; w: number }[] = [];
  symbols.forEach((sym) => {
    const widths = C128_WIDTHS[sym].split("").map(Number);
    widths.forEach((w, i) => bars.push({ isBar: i % 2 === 0, w }));
  });
  bars.push({ isBar: true, w: 2 });
  return bars;
}

function Barcode({ value, height = 84, fullscreen = false, onToggleFullscreen }: { value: string; height?: number; fullscreen?: boolean; onToggleFullscreen?: () => void }) {
  const bars = useMemo(() => buildBars(value), [value]);
  const totalModules = bars.reduce((s, b) => s + b.w, 0);
  const quiet = 10;
  const viewW = totalModules + quiet * 2;
  let x = quiet;
  return (
    <div style={{ width: "100%", position: "relative" }}>
      {onToggleFullscreen && (
        <button
          onClick={onToggleFullscreen}
          style={{ position: "absolute", top: -20, right: 0, background: "none", border: "none", color: C.paperMuted, cursor: "pointer", zIndex: 5, padding: 4 }}
          aria-label={fullscreen ? "Minimize barcode" : "Fullscreen barcode"}
        >
          {fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
      )}
      <svg viewBox={`0 0 ${viewW} ${height}`} width="100%" height={height} preserveAspectRatio="none" role="img" aria-label={`Barcode ${value}`}>
        <rect x="0" y="0" width={viewW} height={height} fill={C.paper} />
        {bars.map((b, i) => {
          const rect = b.isBar ? <rect key={i} x={x} y={0} width={b.w} height={height} fill={C.inkPrint} /> : null;
          x += b.w;
          return rect;
        })}
      </svg>
      <div style={{ fontFamily: MONO, color: C.inkPrint, textAlign: "center", letterSpacing: "0.25em", fontWeight: 700, fontSize: fullscreen ? 20 : 15, marginTop: 4 }}>
        {sanitizeForBarcode(value)}
      </div>
    </div>
  );
}

/* ==================================================================== */
/*  Types                                                                */
/* ==================================================================== */
interface Prescription {
  key: string;
  insuranceApproval: string;
  membershipId: string;
  loyaltyName: string;
  loyaltyPhone: string;
  descriptions: string[];
  netValue: number;
  firstSeenDate: string;
  status: "queue" | "due" | "scheduled" | "dispensed";
  dueDate?: string;
  notes?: string;
  history?: HistoryEntry[];
  createdAt: string;
}
interface HistoryEntry {
  action: string;
  timestamp: string;
  details?: string;
}
interface Ghost {
  id: string;
  key: string;
  prevState: Prescription | null;
  label: string;
  name: string;
}
interface AppStore {
  sheetUrl: string;
  lastSync: string | null;
  prescriptions: Record<string, Prescription>;
  settings: AppSettings;
}
interface AppSettings {
  soundEnabled: boolean;
  autoSyncInterval: number;
  reducedMotion: boolean;
  confirmActions: boolean;
  defaultSort: "date" | "value" | "name";
  theme: "dark" | "light" | "system";
}

/* ==================================================================== */
/*  Storage helpers                                                      */
/* ==================================================================== */
const STORE_KEY = "rx-tracker-store";
const emptySettings = (): AppSettings => ({
  soundEnabled: true,
  autoSyncInterval: 0,
  reducedMotion: false,
  confirmActions: true,
  defaultSort: "date",
  theme: "dark",
});
const emptyStore = (): AppStore => ({
  sheetUrl: "",
  lastSync: null,
  prescriptions: {},
  settings: emptySettings(),
});

async function loadStore(): Promise<AppStore> {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...emptyStore(), ...parsed, settings: { ...emptySettings(), ...parsed.settings } };
    }
  } catch (e) {}
  return emptyStore();
}
async function saveStore(store: AppStore) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch (e) {
    console.error("Storage save failed", e);
  }
}

/* ==================================================================== */
/*  CSV parsing / prescription grouping                                  */
/* ==================================================================== */
function num(v: any) {
  if (v === undefined || v === null) return 0;
  const n = parseFloat(String(v).replace(/,/g, "").trim());
  return isNaN(n) ? 0 : n;
}
function parseCsvToPrescriptions(csvText: string): Omit<Prescription, "status" | "dueDate" | "notes" | "history" | "createdAt">[] {
  const { data } = Papa.parse(csvText, { header: true, skipEmptyLines: true });
  const map: Record<string, any> = {};
  const order: string[] = [];
  for (const row of data as any[]) {
    const insuranceApproval = (row["Insurance Approval"] || "").toString().trim();
    const membershipId = (row["Membership ID"] || "").toString().trim();
    const loyaltyName = (row["Loyalty Name"] || "").toString().trim();
    const trxDate = (row["Trx Date"] || "").toString().trim();
    if (!insuranceApproval || !membershipId || !loyaltyName || !trxDate) continue;
    if (!/^\d/.test(insuranceApproval)) continue;
    const key = `${insuranceApproval}|${membershipId}`;
    const description = (row["Description"] || "").toString().trim();
    const grossValue = num(row["Gross Value"]);
    const loyaltyPhone = (row["Loyalty Phone"] || "").toString().replace(/\D/g, "");
    if (!map[key]) {
      map[key] = { key, insuranceApproval, membershipId, loyaltyName, loyaltyPhone, descriptions: [], netValue: 0, firstSeenDate: trxDate };
      order.push(key);
    }
    const p = map[key];
    if (description && !p.descriptions.includes(description)) p.descriptions.push(description);
    p.netValue += grossValue;
  }
  return order.map((k) => map[k]);
}
function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function nowISO() {
  return new Date().toISOString();
}
function toLocalPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length >= 9) return "0" + digits.slice(-9);
  return phone;
}
function isPlaceholder(p: Prescription) {
  return p.loyaltyName.toLowerCase().includes("non loyal") || p.loyaltyPhone === "12345";
}

/* ==================================================================== */
/*  Shared visual primitives                                             */
/* ==================================================================== */
function Perforation({ holeCount = 14 }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "0 10px", position: "relative", top: 6, zIndex: 2 }}>
      {Array.from({ length: holeCount }).map((_, i) => (
        <span key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: C.ink, display: "block", flexShrink: 0 }} />
      ))}
    </div>
  );
}

function Ticket({ children, style, accent }: { children: React.ReactNode; style?: React.CSSProperties; accent?: string }) {
  return (
    <div style={{ position: "relative", ...style }}>
      <Perforation />
      <div style={{ background: C.paper, borderRadius: 4, padding: "18px 16px 16px", boxShadow: "0 14px 30px -12px rgba(0,0,0,0.55)", borderTop: accent ? `3px solid ${accent}` : "none" }}>
        {children}
      </div>
    </div>
  );
}

function CutDivider({ label }: { label?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "10px 0" }}>
      <div style={{ flex: 1, borderTop: `1.5px dashed ${C.cutLine}` }} />
      {label && <span style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.15em", color: C.paperMuted, fontWeight: 700 }}>{label}</span>}
      <div style={{ flex: 1, borderTop: `1.5px dashed ${C.cutLine}` }} />
    </div>
  );
}

function Pill({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span style={{ fontFamily: MONO, fontSize: 10, fontWeight: 800, letterSpacing: "0.05em", color: "#12161C", background: color, borderRadius: 999, padding: "4px 9px", whiteSpace: "nowrap" }}>
      {children}
    </span>
  );
}

function StatTile({ label, value, color, icon: Icon, onClick }: { label: string; value: number; color: string; icon?: any; onClick?: () => void }) {
  return (
    <motion.button
      whileTap={onClick ? { scale: 0.96 } : undefined}
      onClick={onClick}
      style={{ background: C.panel, border: `1px solid ${C.panelBorder}`, borderRadius: 10, padding: "10px 0", display: "flex", flexDirection: "column", alignItems: "center", cursor: onClick ? "pointer" : "default", borderTop: `3px solid ${color}` }}
    >
      {Icon && <Icon size={14} color={color} style={{ marginBottom: 2 }} />}
      <span style={{ fontFamily: MONO, fontSize: 19, fontWeight: 800, color }}>{value}</span>
      <span style={{ fontSize: 9.5, color: C.textMuted, marginTop: 2, letterSpacing: "0.08em", fontWeight: 700 }}>{label.toUpperCase()}</span>
    </motion.button>
  );
}

function ActionButton({ icon: Icon, label, sub, color, onClick }: { icon: any; label: string; sub: string; color: string; onClick: () => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      style={{ borderRadius: 10, padding: "12px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 3, background: color, border: "none", color: "#14181F", cursor: "pointer" }}
    >
      <Icon size={17} />
      <span style={{ fontSize: 11.5, fontWeight: 800 }}>{label}</span>
      <span style={{ fontSize: 9.5, opacity: 0.75 }}>{sub}</span>
    </motion.button>
  );
}

/* ==================================================================== */
/*  Empty States                                                         */
/* ==================================================================== */
function EmptyState({ icon: Icon, title, subtitle, action }: { icon: any; title: string; subtitle: string; action?: { label: string; onClick: () => void } }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ minHeight: "60vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 32px", textAlign: "center", gap: 12 }}
    >
      <div style={{ width: 64, height: 64, borderRadius: 16, background: C.panel, display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${C.panelBorder}` }}>
        <Icon color={C.go} size={30} />
      </div>
      <p style={{ fontWeight: 700, fontSize: 16, margin: 0 }}>{title}</p>
      <p style={{ color: C.textMuted, fontSize: 13, margin: 0, lineHeight: 1.5 }}>{subtitle}</p>
      {action && (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={action.onClick}
          style={{ marginTop: 8, background: C.go, color: "#0F1A18", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
        >
          {action.label}
        </motion.button>
      )}
    </motion.div>
  );
}

/* ==================================================================== */
/*  Confetti Celebration                                                 */
/* ==================================================================== */
function triggerConfetti() {
  const opts = { spread: 70, origin: { y: 0.7 }, colors: [C.go, C.hold, C.highlight, "#4ECDC4", "#FFE66D"] };
  confetti({ ...opts, particleCount: 60, angle: 60 });
  confetti({ ...opts, particleCount: 60, angle: 120 });
}

/* ==================================================================== */
/*  Global Toast System                                                  */
/* ==================================================================== */
interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

const ToastContext = React.createContext<{ showToast: (msg: string, type?: "success" | "error" | "info") => void }>({ showToast: () => {} });

function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const showToast = useCallback((message: string, type: "success" | "error" | "info" = "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);

  const colors = { success: C.go, error: C.urgent, info: C.hold };
  const icons = { success: CheckCircle2, error: AlertTriangle, info: Bell };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div style={{ position: "fixed", top: 16, left: 16, right: 16, zIndex: 100, display: "flex", flexDirection: "column", gap: 8, pointerEvents: "none" }}>
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon = icons[t.type];
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                style={{ background: C.panel, border: `1px solid ${C.panelBorder}`, borderLeft: `4px solid ${colors[t.type]}`, borderRadius: 10, padding: "10px 14px", display: "flex", alignItems: "center", gap: 10, boxShadow: "0 10px 30px rgba(0,0,0,0.4)", pointerEvents: "auto" }}
              >
                <Icon size={16} color={colors[t.type]} />
                <span style={{ fontSize: 13, fontWeight: 600 }}>{t.message}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

/* ==================================================================== */
/*  Ghost Toast — Undo system                                            */
/* ==================================================================== */
function GhostToast({ ghost, onUndo, onDismiss, lifetime, index }: { ghost: Ghost; onUndo: (g: Ghost) => void; onDismiss: (id: string) => void; lifetime: number; index: number }) {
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
      style={{ background: C.paper, borderRadius: 10, padding: "10px 12px", marginBottom: 8, boxShadow: "0 10px 24px -10px rgba(0,0,0,0.6)", position: "relative", overflow: "hidden" }}
    >
      <div style={{ position: "absolute", left: 0, bottom: 0, height: 3, width: `${pct}%`, background: C.hold, transition: "width 100ms linear" }} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontFamily: MONO, fontSize: 12.5, fontWeight: 800, color: C.inkPrint, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{ghost.name}</p>
          <p style={{ margin: "1px 0 0", fontSize: 11, color: C.paperMuted }}>{ghost.label}</p>
        </div>
        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
          <button onClick={() => onUndo(ghost)} style={{ background: C.inkPrint, color: C.paper, border: "none", borderRadius: 7, padding: "7px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
            <Undo2 size={12} /> Undo
          </button>
          <button onClick={() => onDismiss(ghost.id)} aria-label="Dismiss" style={{ background: "none", border: "none", color: C.paperMuted, fontSize: 16, cursor: "pointer", padding: "0 4px" }}>×</button>
        </div>
      </div>
    </motion.div>
  );
}

function GhostStack({ ghosts, onUndo, onDismiss, lifetime }: { ghosts: Ghost[]; onUndo: (g: Ghost) => void; onDismiss: (id: string) => void; lifetime: number }) {
  if (ghosts.length === 0) return null;
  const visible = ghosts.slice(-2).reverse();
  return (
    <div style={{ position: "fixed", left: 14, right: 14, bottom: 78, zIndex: 30 }}>
      <AnimatePresence>
        {visible.map((g, i) => (
          <GhostToast key={g.id} ghost={g} onUndo={onUndo} onDismiss={onDismiss} lifetime={lifetime} index={i} />
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ==================================================================== */
/*  Bottom Navigation                                                    */
/* ==================================================================== */
function BottomNav({ tab, setTab, queueCount, dueCount, overdueCount }: { tab: string; setTab: (t: string) => void; queueCount: number; dueCount: number; overdueCount: number }) {
  const items = [
    { id: "home", label: "Home", icon: Home },
    { id: "scan", label: "Scan", icon: ScanLine, badge: queueCount, badgeColor: C.stop },
    { id: "due", label: "Due", icon: ListChecks, badge: dueCount, badgeColor: overdueCount > 0 ? C.urgent : C.hold },

  ];
  return (
    <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: C.panel, borderTop: `1px solid ${C.panelBorder}`, display: "flex", zIndex: 50 }}>
      {items.map(({ id, label, icon: Icon, badge, badgeColor }) => {
        const active = tab === id;
        return (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, padding: "12px 0", position: "relative", background: "none", border: "none", color: active ? C.go : C.textMuted, cursor: "pointer", transition: "color 0.15s" }}
          >
            <Icon size={21} />
            <span style={{ fontSize: 11, fontWeight: 600, fontFamily: SANS }}>{label}</span>
            {!!badge && (
              <span style={{ position: "absolute", top: 6, right: "26%", background: badgeColor, color: "#12161C", fontSize: 10, fontWeight: 800, fontFamily: MONO, borderRadius: 999, minWidth: 16, height: 16, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 3px" }}>
                {badge}
              </span>
            )}
            {active && <motion.div layoutId="nav-indicator" style={{ position: "absolute", top: 0, left: "20%", right: "20%", height: 2, background: C.go, borderRadius: 1 }} />}
          </button>
        );
      })}
    </div>
  );
}

/* ==================================================================== */
/*  Home Screen                                                          */
/* ==================================================================== */
function HomeScreen({
  store, queue, due, scheduled, dispensed, syncing, syncMsg,
  onUrlChange, onSync, onPasteSync, onExport, onImportClick, onClearAll,
  onNavigate
}: {
  store: AppStore; queue: Prescription[]; due: Prescription[]; scheduled: Prescription[]; dispensed: Prescription[];
  syncing: boolean; syncMsg: string; onUrlChange: (url: string) => void; onSync: () => void;
  onPasteSync: (text: string) => void; onExport: () => void; onImportClick: () => void; onClearAll: () => void;
  onNavigate: (tab: string) => void;
}) {
  const [urlDraft, setUrlDraft] = useState(store.sheetUrl);
  const [showPaste, setShowPaste] = useState(false);
  const [pasteDraft, setPasteDraft] = useState("");
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const { showToast } = React.useContext(ToastContext);

  const totalValue = [...queue, ...due, ...scheduled].reduce((s, p) => s + p.netValue, 0);

  return (
    <div style={{ padding: "36px 20px 24px" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: C.paper, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontWeight: 800, color: C.inkPrint }}>Rx</div>
          <h1 style={{ fontFamily: MONO, fontSize: 19, fontWeight: 700, letterSpacing: "-0.01em", margin: 0 }}>REFILL LOG</h1>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={() => setShowShortcuts(true)} style={{ background: "none", border: "none", color: C.textMuted, cursor: "pointer", padding: 6, borderRadius: 6 }} aria-label="Keyboard shortcuts">
            <Keyboard size={18} />
          </button>
          <button onClick={() => setShowSettings(true)} style={{ background: "none", border: "none", color: C.textMuted, cursor: "pointer", padding: 6, borderRadius: 6 }} aria-label="Settings">
            <Settings size={18} />
          </button>
        </div>
      </div>
      <p style={{ color: C.textMuted, fontSize: 13, margin: "2px 0 22px" }}>Scan-driven insurance refill queue · Branch 558</p>

      {/* Stats Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 22 }}>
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
          style={{ background: C.panel, border: `1px solid ${C.panelBorder}`, borderRadius: 10, padding: "12px 16px", marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <TrendingUp size={16} color={C.go} />
            <span style={{ fontSize: 12, color: C.textMuted }}>Active queue value</span>
          </div>
          <span style={{ fontFamily: MONO, fontSize: 16, fontWeight: 800, color: C.go }}>SAR {totalValue.toFixed(2)}</span>
        </motion.div>
      )}

      {/* Sync Ticket */}
      <Ticket accent={C.go}>
        <label style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: C.paperMuted, fontWeight: 800 }}>GOOGLE SHEET · CSV LINK</label>
        <div style={{ marginTop: 6 }}>
          <input
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onBlur={() => onUrlChange(urlDraft)}
            placeholder="https://docs.google.com/.../pub?output=csv"
            style={{ width: "100%", background: "#fff", border: `1px solid ${C.paperEdge}`, borderRadius: 6, padding: "9px 10px", color: C.inkPrint, fontFamily: MONO, fontSize: 12.5, boxSizing: "border-box" }}
          />
        </div>
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={onSync}
          disabled={syncing}
          style={{ width: "100%", marginTop: 12, background: syncing ? C.paperEdge : C.go, color: "#0F1A18", fontFamily: SANS, fontWeight: 700, border: "none", borderRadius: 8, padding: "12px 0", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, cursor: syncing ? "default" : "pointer" }}
        >
          <RefreshCw size={17} className={syncing ? "animate-spin" : ""} />
          {syncing ? "Syncing…" : "Sync new records"}
        </motion.button>
        {syncMsg && <p style={{ fontSize: 11.5, color: C.paperMuted, marginTop: 8, fontFamily: SANS }}>{syncMsg}</p>}
        {store.lastSync && <p style={{ fontSize: 10.5, color: C.paperMuted, marginTop: 2, fontFamily: MONO }}>LAST SYNC {new Date(store.lastSync).toLocaleString()}</p>}

        <button onClick={() => setShowPaste((s) => !s)} style={{ width: "100%", marginTop: 10, background: "none", border: "none", color: C.paperMuted, fontSize: 11.5, textDecoration: "underline", cursor: "pointer", fontFamily: SANS }}>
          {showPaste ? "Hide paste-CSV option" : "Link blocked? Paste CSV instead"}
        </button>
        <AnimatePresence>
          {showPaste && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: "hidden" }}>
              <div style={{ marginTop: 8 }}>
                <p style={{ fontSize: 11, color: C.paperMuted, margin: "0 0 6px" }}>Open the CSV link, select all, copy, paste raw text below.</p>
                <textarea value={pasteDraft} onChange={(e) => setPasteDraft(e.target.value)} rows={4} placeholder="Location,Machine Code,Receipt Number,..." style={{ width: "100%", background: "#fff", border: `1px solid ${C.paperEdge}`, borderRadius: 6, padding: "8px 10px", color: C.inkPrint, fontFamily: MONO, fontSize: 11, boxSizing: "border-box" }} />
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => { onPasteSync(pasteDraft); setPasteDraft(""); setShowPaste(false); }}
                  style={{ width: "100%", marginTop: 8, background: C.inkPrint, color: C.paper, fontWeight: 700, border: "none", borderRadius: 6, padding: "10px 0", cursor: "pointer" }}
                >
                  Sync from pasted CSV
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Ticket>

      <div style={{ height: 14 }} />

      {/* Quick Actions */}
      <div style={{ background: C.panel, border: `1px solid ${C.panelBorder}`, borderRadius: 12, padding: 16, marginBottom: 16 }}>
        <p style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: C.textMuted, fontWeight: 800, margin: "0 0 10px" }}>QUICK ACTIONS</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 8 }}>
          <QuickActionButton icon={Download} label="Export JSON" onClick={onExport} />
          <QuickActionButton icon={Upload} label="Import JSON" onClick={onImportClick} />
          <QuickActionButton icon={BarChart3} label="Export CSV" onClick={() => {
            const all = Object.values(store.prescriptions);
            if (!all.length) { showToast("No data to export", "error"); return; }
            const headers = ["ID", "Reference", "Name", "Phone", "Descriptions", "Net Value", "Status", "Due Date"];
            const rows = all.map(p => [p.insuranceApproval, p.membershipId, p.loyaltyName, p.loyaltyPhone, p.descriptions.join("; "), p.netValue.toFixed(2), p.status, p.dueDate || ""]);
            const csv = [headers.join(","), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n");
            const blob = new Blob([csv], { type: "text/csv" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = `rx-export-${todayISO()}.csv`; a.click();
            URL.revokeObjectURL(url);
            showToast("CSV exported");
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
      <div style={{ background: C.panel, border: `1px solid ${C.panelBorder}`, borderRadius: 12, padding: 16 }}>
        <p style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: C.urgent, fontWeight: 800, margin: "0 0 10px" }}>DANGER ZONE</p>
        <button onClick={onClearAll} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: "rgba(193,68,58,0.1)", border: `1px solid ${C.urgent}`, color: C.urgent, fontSize: 12.5, padding: "10px 0", cursor: "pointer", borderRadius: 8, fontWeight: 700 }}>
          <Trash2 size={14} /> Erase all local data
        </button>
      </div>

      <p style={{ fontSize: 11, color: "#555E6E", marginTop: 18, lineHeight: 1.5 }}>
        Data is stored locally in this browser only. Barcodes depend on your scanner reading the phone display — raise brightness if scans are inconsistent.
      </p>

      {/* Keyboard Shortcuts Modal */}
      <AnimatePresence>
        {showShortcuts && (
          <Modal onClose={() => setShowShortcuts(false)} title="Keyboard Shortcuts">
            <div style={{ display: "grid", gap: 8 }}>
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
                <div key={key} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <kbd style={{ fontFamily: MONO, fontSize: 11, background: C.ink, border: `1px solid ${C.panelBorder}`, borderRadius: 5, padding: "3px 8px", color: C.go, fontWeight: 700, minWidth: 80, textAlign: "center" }}>{key}</kbd>
                  <span style={{ fontSize: 13, color: C.textMuted }}>{desc}</span>
                </div>
              ))}
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <SettingsModal settings={store.settings} onUpdate={(s) => { store.settings = s; saveStore(store); }} onClose={() => setShowSettings(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function QuickActionButton({ icon: Icon, label, onClick }: { icon: any; label: string; onClick: () => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: C.ink, border: `1px solid ${C.panelBorder}`, borderRadius: 8, padding: "10px 0", color: C.textPrimary, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
    >
      <Icon size={14} /> {label}
    </motion.button>
  );
}

/* ==================================================================== */
/*  Modal Component                                                      */
/* ==================================================================== */
function Modal({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end", zIndex: 80 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        style={{ background: C.panel, borderRadius: "20px 20px 0 0", padding: "24px 20px 32px", width: "100%", maxHeight: "85vh", overflowY: "auto", border: `1px solid ${C.panelBorder}` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontFamily: MONO, fontSize: 16, fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", color: C.textMuted, cursor: "pointer", padding: 4 }}>
            <X size={20} />
          </button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}

/* ==================================================================== */
/*  Settings Modal                                                       */
/* ==================================================================== */
function SettingsModal({ settings, onUpdate, onClose }: { settings: AppSettings; onUpdate: (s: AppSettings) => void; onClose: () => void }) {
  const s = settings;
  const row = (label: string, children: React.ReactNode) => (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${C.panelBorder}` }}>
      <span style={{ fontSize: 13 }}>{label}</span>
      {children}
    </div>
  );
  return (
    <Modal onClose={onClose} title="Settings">
      {row("Sound Effects",
        <button onClick={() => onUpdate({ ...s, soundEnabled: !s.soundEnabled })} style={{ background: s.soundEnabled ? C.go : C.panelBorder, border: "none", borderRadius: 20, width: 44, height: 24, display: "flex", alignItems: "center", padding: 2, cursor: "pointer", justifyContent: s.soundEnabled ? "flex-end" : "flex-start" }}>
          <div style={{ width: 20, height: 20, borderRadius: "50%", background: "#fff" }} />
        </button>
      )}
      {row("Confirm Destructive Actions",
        <button onClick={() => onUpdate({ ...s, confirmActions: !s.confirmActions })} style={{ background: s.confirmActions ? C.go : C.panelBorder, border: "none", borderRadius: 20, width: 44, height: 24, display: "flex", alignItems: "center", padding: 2, cursor: "pointer", justifyContent: s.confirmActions ? "flex-end" : "flex-start" }}>
          <div style={{ width: 20, height: 20, borderRadius: "50%", background: "#fff" }} />
        </button>
      )}
      {row("Default Sort",
        <select
          value={s.defaultSort}
          onChange={(e) => onUpdate({ ...s, defaultSort: e.target.value as any })}
          style={{ background: C.ink, border: `1px solid ${C.panelBorder}`, borderRadius: 6, padding: "5px 10px", color: C.textPrimary, fontSize: 12 }}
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
          style={{ background: C.ink, border: `1px solid ${C.panelBorder}`, borderRadius: 6, padding: "5px 10px", color: C.textPrimary, fontSize: 12 }}
        >
          <option value={0}>Off</option>
          <option value={1}>Every 1 min</option>
          <option value={5}>Every 5 min</option>
          <option value={15}>Every 15 min</option>
          <option value={30}>Every 30 min</option>
        </select>
      )}
      <div style={{ marginTop: 16, padding: 12, background: C.ink, borderRadius: 8, border: `1px solid ${C.panelBorder}` }}>
        <p style={{ margin: "0 0 6px", fontSize: 11, color: C.textMuted }}>STORAGE INFO</p>
        <p style={{ margin: 0, fontFamily: MONO, fontSize: 12, color: C.paperMuted }}>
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

/* ==================================================================== */
/*  Scan Screen — Enhanced tear-off ticket stack                         */
/* ==================================================================== */
function ScanScreen({ queue, onAction }: { queue: Prescription[]; onAction: (key: string, patch: Partial<Prescription>) => void }) {
  const [phase, setPhase] = useState<"insurance" | "membership">("insurance");
  const [tear, setTear] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateDraft, setDateDraft] = useState("");
  const [peek, setPeek] = useState(false);
  const [barcodeFullscreen, setBarcodeFullscreen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const touchStart = useRef<number | null>(null);
  const lastTap = useRef(0);
  const reduced = prefersReducedMotion();
  const { showToast } = React.useContext(ToastContext);

  const current = queue[0];
  const needsInfo = current && isPlaceholder(current);
  useEffect(() => { setPhase("insurance"); setTear(null); setPeek(false); setBarcodeFullscreen(false); setEditName(""); setEditPhone(""); }, [current?.key]);

  if (!current) {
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
      onAction(current.key, { status: "due", dueDate: todayISO(), history: [...(current.history || []), { action: "marked-due", timestamp: nowISO(), details: `Due date set to ${todayISO()}` }] });
      showToast(`${current.loyaltyName} marked as due`, "success");
    });
  }
  function markDispensed() {
    SFX.play("swipe");
    runTear("up", () => {
      onAction(current.key, { status: "dispensed", history: [...(current.history || []), { action: "dispensed", timestamp: nowISO() }] });
      showToast(`${current.loyaltyName} marked as dispensed`, "success");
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
      onAction(current.key, { status: "scheduled", dueDate: dateDraft, history: [...(current.history || []), { action: "rescheduled", timestamp: nowISO(), details: `Due date set to ${dateDraft}` }] });
      showToast(`${current.loyaltyName} rescheduled to ${dateDraft}`, "info");
    });
  }
  function onTouchStart(e: React.TouchEvent) { e.preventDefault(); touchStart.current = e.touches[0].clientY; }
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
    <div style={{ padding: "26px 18px 0" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, color: C.textMuted, fontSize: 12.5, fontFamily: MONO }}>
          <ScanLine size={14} /> {queue.length} IN QUEUE
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontFamily: MONO, fontSize: 11, color: C.paperMuted }}>SAR {current.netValue.toFixed(2)}</span>
          {queue.length > 1 && (
            <button onClick={() => setPeek((v) => !v)} style={{ background: C.panel, border: `1px solid ${C.panelBorder}`, borderRadius: 6, padding: "4px 8px", color: C.textMuted, fontSize: 10, fontFamily: MONO, cursor: "pointer" }}>
              {peek ? <EyeOff size={12} /> : <Eye size={12} />} {peek ? "Hide" : "Peek"}
            </button>
          )}
        </div>
      </div>

      {/* Ghost stack peeking behind */}
      <div style={{ position: "relative", height: 0 }}>
        {queue.length > 1 && (
          <motion.div
            onClick={() => setPeek((v) => !v)}
            style={{ position: "absolute", top: -6, left: 8, right: 8, height: 40, background: C.paperEdge, borderRadius: 4, opacity: 0.55, cursor: "pointer", display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 4 }}
            animate={{ rotate: peek ? 0 : -2 }}
          >
            <AnimatePresence>
              {peek && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ fontFamily: MONO, fontSize: 10, color: C.paperMuted, fontWeight: 700 }}>
                  NEXT · {queue[1].loyaltyName} · SAR {queue[1].netValue.toFixed(2)}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        )}
        {queue.length > 2 && <div style={{ position: "absolute", top: -10, left: 14, right: 14, height: 40, background: C.paperEdge, borderRadius: 4, transform: "rotate(2deg)", opacity: 0.35 }} />}
      </div>

      {/* Main ticket */}
      <motion.div
        style={{ transform: tearTransform, opacity: tearOpacity, transition: reduced ? "none" : "transform 260ms cubic-bezier(.4,0,.2,1), opacity 260ms", position: "relative", zIndex: 1 }}
      >
        <Ticket accent={phase === "insurance" ? C.go : C.hold}>
          {/* Patient info */}
          {needsInfo ? (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <Pill color={C.urgent}>MISSING INFO</Pill>
                <span style={{ fontFamily: MONO, fontSize: 10, color: C.paperMuted }}>Enter patient details to continue</span>
              </div>
              <label style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: C.paperMuted, fontWeight: 800, display: "block", marginBottom: 4 }}>PATIENT NAME</label>
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="e.g. Ahmed Al-Mansour"
                style={{ width: "100%", background: "#fff", border: `1px solid ${C.paperEdge}`, borderRadius: 6, padding: "9px 10px", color: C.inkPrint, fontFamily: SANS, fontSize: 13, boxSizing: "border-box", marginBottom: 8 }}
              />
              <label style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: C.paperMuted, fontWeight: 800, display: "block", marginBottom: 4 }}>PHONE NUMBER</label>
              <input
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value.replace(/\D/g, ""))}
                placeholder="e.g. 966501234567"
                style={{ width: "100%", background: "#fff", border: `1px solid ${C.paperEdge}`, borderRadius: 6, padding: "9px 10px", color: C.inkPrint, fontFamily: MONO, fontSize: 13, boxSizing: "border-box", marginBottom: 10 }}
              />
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  if (!editName.trim()) { showToast("Please enter a name", "error"); return; }
                  if (!editPhone.trim()) { showToast("Please enter a phone number", "error"); return; }
                  onAction(current.key, { loyaltyName: editName.trim(), loyaltyPhone: editPhone.trim(), history: [...(current.history || []), { action: "info-updated", timestamp: nowISO(), details: `Name: ${editName.trim()}, Phone: ${editPhone.trim()}` }] });
                  showToast("Patient info saved", "success");
                  SFX.play("success");
                }}
                style={{ width: "100%", background: C.highlight, color: "#0F1A18", fontWeight: 700, border: "none", borderRadius: 8, padding: "10px 0", cursor: "pointer", fontFamily: SANS }}
              >
                Save & Continue
              </motion.button>
            </div>
          ) : (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p style={{ fontFamily: MONO, fontWeight: 800, color: C.inkPrint, margin: 0, fontSize: 15.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{current.loyaltyName}</p>
                  <p style={{ fontFamily: MONO, fontSize: 11, color: C.paperMuted, margin: "3px 0 0" }}>ID {current.insuranceApproval}</p>
                </div>
                <span style={{ fontFamily: MONO, fontSize: 12, fontWeight: 800, color: C.go, flexShrink: 0 }}>SAR {current.netValue.toFixed(2)}</span>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {current.descriptions.map((d, i) => (
                  <span key={i} style={{ fontSize: 10.5, background: "rgba(33,30,25,0.08)", color: C.inkPrint, borderRadius: 4, padding: "4px 7px", fontFamily: SANS }}>{d}</span>
                ))}
              </div>
            </>
          )}

          {phase === "insurance" ? (
            <>
              <CutDivider label="STEP 1 · ID" />
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => { SFX.play("click"); setPhase("membership"); }}
                style={{ background: "none", border: "none", padding: 0, width: "100%", cursor: "pointer" }}
              >
                <Barcode value={current.insuranceApproval} />
              </motion.button>
              <p style={{ textAlign: "center", color: C.paperMuted, fontSize: 11.5, marginTop: 10 }}>
                Tap the barcode after scanning to continue · or press <kbd style={{ fontFamily: MONO, fontSize: 10, background: "rgba(33,30,25,0.08)", padding: "1px 5px", borderRadius: 3 }}>Space</kbd>
              </p>
            </>
          ) : (
            <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onClick={onTap} style={{ touchAction: "none" }}>
              <CutDivider label="STEP 2 · REFERENCE" />
              <Barcode value={current.membershipId} height={barcodeFullscreen ? 140 : 84} fullscreen={barcodeFullscreen} onToggleFullscreen={() => setBarcodeFullscreen((v) => !v)} />
              <p style={{ textAlign: "center", color: C.paperMuted, fontSize: 11.5, marginTop: 10 }}>
                Swipe ↓ approved · Swipe ↑ dispensed · Double-tap reschedule
              </p>
            </div>
          )}
        </Ticket>
      </motion.div>

      {/* Action buttons */}
      {phase === "membership" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, margin: "16px 0 20px" }}>
          <ActionButton icon={ArrowDown} label="Approved" sub="Due today" color={C.go} onClick={markDue} />
          <ActionButton icon={ArrowUp} label="Dispensed" sub="Close" color={C.stop} onClick={markDispensed} />
          <ActionButton icon={Hand} label="Rejected" sub="Reschedule" color={C.hold} onClick={openReschedule} />
        </motion.div>
      )}

      {/* Gesture hint */}
      {phase === "membership" && (
        <div style={{ display: "flex", justifyContent: "center", gap: 16, marginBottom: 20 }}>
          <GestureHint icon={ArrowDown} label="Swipe down" color={C.go} />
          <GestureHint icon={Hand} label="Double tap" color={C.hold} />
          <GestureHint icon={ArrowUp} label="Swipe up" color={C.stop} />
        </div>
      )}

      {/* Date Picker Modal */}
      <AnimatePresence>
        {showDatePicker && (
          <Modal onClose={() => setShowDatePicker(false)} title="Reschedule Refill">
            <p style={{ fontSize: 13, color: C.textMuted, margin: "0 0 16px" }}>Set the due date returned by the POS system.</p>
            <input
              type="date"
              value={dateDraft}
              onChange={(e) => setDateDraft(e.target.value)}
              style={{ width: "100%", background: C.ink, border: `1px solid ${C.panelBorder}`, borderRadius: 8, padding: "12px 14px", color: C.textPrimary, marginBottom: 16, fontSize: 14, boxSizing: "border-box" }}
            />
            <div style={{ display: "flex", gap: 8 }}>
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setShowDatePicker(false)} style={{ flex: 1, background: C.panel, border: `1px solid ${C.panelBorder}`, color: C.textPrimary, borderRadius: 8, padding: "12px 0", fontWeight: 700, cursor: "pointer" }}>
                Cancel
              </motion.button>
              <motion.button whileTap={{ scale: 0.97 }} onClick={confirmReschedule} style={{ flex: 2, background: C.hold, color: "#241804", fontWeight: 700, border: "none", borderRadius: 8, padding: "12px 0", cursor: "pointer" }}>
                Confirm Date
              </motion.button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}

function GestureHint({ icon: Icon, label, color }: { icon: any; label: string; color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, color, fontSize: 10, fontFamily: MONO }}>
      <Icon size={10} /> {label}
    </div>
  );
}

/* ==================================================================== */
/*  Due & Scheduled Screen — Enhanced with search, filter, sort          */
/* ==================================================================== */
function DueScreen({ items, onAction }: { items: Prescription[]; onAction: (key: string, patch: Partial<Prescription>) => void }) {
  const today = todayISO();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "due" | "scheduled">("due");
  const [sortBy, setSortBy] = useState<"date" | "value" | "name">("date");
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [detailItem, setDetailItem] = useState<Prescription | null>(null);
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const { showToast } = React.useContext(ToastContext);

  const sorted = useMemo(() => {
    let filtered = [...items];
    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter((p) =>
        p.loyaltyName.toLowerCase().includes(q) ||
        p.membershipId.includes(q) ||
        p.insuranceApproval.includes(q) ||
        p.descriptions.some((d) => d.toLowerCase().includes(q))
      );
    }
    if (statusFilter !== "all") {
      filtered = filtered.filter((p) => p.status === statusFilter);
    }
    filtered.sort((a, b) => {
      if (sortBy === "date") return (a.dueDate || "").localeCompare(b.dueDate || "");
      if (sortBy === "value") return b.netValue - a.netValue;
      return a.loyaltyName.localeCompare(b.loyaltyName);
    });
    return filtered;
  }, [items, search, statusFilter, sortBy]);

  function waMessage(p: Prescription) {
    const list = p.descriptions.join("، ");
    return `مرحباً ${p.loyaltyName}،\nنود تذكيركم بأن تجديد صرف الأدوية التالية أصبح متاحاً:\n${list}\nنأمل زيارتكم للصيدلية في أقرب وقت.\nصيدلية فرع 558`;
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
    return <EmptyState icon={ListChecks} title="No due or scheduled refills" subtitle="Refills marked as due or rescheduled will appear here." />;
  }

  return (
    <div style={{ padding: "26px 18px 0" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <h2 style={{ fontFamily: MONO, fontSize: 16, fontWeight: 700, margin: 0 }}>DUE & SCHEDULED</h2>
        <span style={{ fontFamily: MONO, fontSize: 11, color: C.textMuted }}>{sorted.length} of {items.length}</span>
      </div>

      {/* Search */}
      <div style={{ position: "relative", marginBottom: 10 }}>
        <Search size={15} color={C.textMuted} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, member ID, medicine..."
          style={{ width: "100%", background: C.panel, border: `1px solid ${C.panelBorder}`, borderRadius: 10, padding: "10px 12px 10px 36px", color: C.textPrimary, fontSize: 13, boxSizing: "border-box", outline: "none" }}
        />
        {search && (
          <button onClick={() => setSearch("")} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: C.textMuted, cursor: "pointer", padding: 2 }}>
            <X size={14} />
          </button>
        )}
      </div>

      {/* Filter & Sort */}
      <div style={{ display: "flex", gap: 8, marginBottom: 14, alignItems: "center" }}>
        <div style={{ display: "flex", gap: 4, flex: 1 }}>
          {(["all", "due", "scheduled"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              style={{ flex: 1, padding: "6px 0", borderRadius: 6, border: "none", fontSize: 11, fontWeight: 700, fontFamily: MONO, cursor: "pointer", textTransform: "uppercase", background: statusFilter === f ? C.go : C.panel, color: statusFilter === f ? "#0F1A18" : C.textMuted }}
            >
              {f}
            </button>
          ))}
        </div>
        <div style={{ position: "relative" }}>
          <button onClick={() => setShowSortMenu((v) => !v)} style={{ background: C.panel, border: `1px solid ${C.panelBorder}`, borderRadius: 6, padding: "6px 8px", color: C.textMuted, cursor: "pointer", display: "flex", alignItems: "center" }}>
            <SortAsc size={14} />
          </button>
          <AnimatePresence>
            {showSortMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                style={{ position: "absolute", right: 0, top: 36, background: C.panel, border: `1px solid ${C.panelBorder}`, borderRadius: 8, padding: 4, zIndex: 10, minWidth: 140, boxShadow: "0 10px 30px rgba(0,0,0,0.4)" }}
              >
                {[
                  { key: "date", label: "Due Date" },
                  { key: "value", label: "Value" },
                  { key: "name", label: "Name" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => { setSortBy(opt.key as any); setShowSortMenu(false); }}
                    style={{ width: "100%", textAlign: "left", padding: "8px 12px", background: sortBy === opt.key ? "rgba(47,158,143,0.15)" : "none", border: "none", borderRadius: 5, color: sortBy === opt.key ? C.go : C.textPrimary, fontSize: 12, cursor: "pointer", fontWeight: sortBy === opt.key ? 700 : 400 }}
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
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <AnimatePresence mode="popLayout">
          {sorted.map((p) => {
            const isDue = p.status === "due";
            const overdue = isDue && p.dueDate && p.dueDate < today;
            const pillColor = isDue ? (overdue ? C.urgent : C.go) : C.hold;
            const pillText = isDue ? (overdue ? "OVERDUE" : "DUE TODAY") : `SCHEDULED ${p.dueDate}`;
            return (
              <motion.div
                key={p.key}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                <Ticket accent={pillColor}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
                    <div style={{ minWidth: 0, flex: 1, cursor: "pointer" }} onClick={() => setDetailItem(p)}>
                      <p style={{ fontFamily: MONO, fontWeight: 800, color: C.inkPrint, margin: 0, fontSize: 14.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.loyaltyName}</p>
                      <p style={{ fontFamily: MONO, fontSize: 10.5, color: C.paperMuted, margin: "2px 0 0" }}>{p.membershipId} · {p.loyaltyPhone || "no phone"}</p>
                    </div>
                    <Pill color={pillColor}>{pillText}</Pill>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                    {p.descriptions.map((d, i) => (
                      <span key={i} style={{ fontSize: 10.5, background: "rgba(33,30,25,0.08)", color: C.inkPrint, borderRadius: 4, padding: "4px 7px" }}>{d}</span>
                    ))}
                  </div>

                  <CutDivider />
                  <div style={{ display: "flex", gap: 8 }}>
                    {p.loyaltyPhone && (
                      <>
                        <a href={`tel:${toLocalPhone(p.loyaltyPhone)}`}
                           style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, background: C.highlight, color: "#0F1A18", fontWeight: 700, borderRadius: 8, padding: "10px 0", fontSize: 13, textDecoration: "none" }}>
                          <Phone size={14} /> Call
                        </a>
                        <a href={`https://wa.me/${p.loyaltyPhone}?text=${encodeURIComponent(waMessage(p))}`} target="_blank" rel="noreferrer"
                           style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, background: C.go, color: "#0F1A18", fontWeight: 700, borderRadius: 8, padding: "10px 0", fontSize: 13, textDecoration: "none" }}>
                          <Send size={14} /> WhatsApp
                        </a>
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={() => copyPhone(p.loyaltyPhone)}
                          style={{ display: "flex", alignItems: "center", justifyContent: "center", background: C.paperEdge, color: C.inkPrint, borderRadius: 8, padding: "10px 12px", border: "none", cursor: "pointer" }}
                          title="Copy phone number"
                        >
                          {copiedPhone === p.loyaltyPhone ? <Check size={14} color={C.go} /> : <Copy size={14} />}
                        </motion.button>
                      </>
                    )}
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => {
                        SFX.play("swipe");
                        onAction(p.key, { status: "dispensed", history: [...(p.history || []), { action: "dispensed", timestamp: nowISO() }] });
                        showToast(`${p.loyaltyName} marked as dispensed`, "success");
                      }}
                      title="Mark as dispensed"
                      style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(33,30,25,0.08)", color: C.inkPrint, borderRadius: 8, padding: "10px 12px", border: "none", cursor: "pointer" }}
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
        <div style={{ textAlign: "center", padding: "40px 0", color: C.textMuted, fontSize: 13 }}>No matches for your search.</div>
      )}

      <div style={{ height: 12 }} />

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

/* ==================================================================== */
/*  Prescription Detail View                                             */
/* ==================================================================== */
function PrescriptionDetail({ p, onClose, onAction }: { p: Prescription; onClose: () => void; onAction: (key: string, patch: Partial<Prescription>) => void }) {
  const [notes, setNotes] = useState(p.notes || "");
  const [detailName, setDetailName] = useState(p.loyaltyName);
  const [detailPhone, setDetailPhone] = useState(p.loyaltyPhone);
  const [detailChanged, setDetailChanged] = useState(false);
  const { showToast } = React.useContext(ToastContext);
  const today = todayISO();
  const isDue = p.status === "due";
  const overdue = isDue && p.dueDate && p.dueDate < today;
  const needsInfo = isPlaceholder(p);

  const onNameChange = (v: string) => { setDetailName(v); setDetailChanged(true); };
  const onPhoneChange = (v: string) => { setDetailPhone(v.replace(/\D/g, "")); setDetailChanged(true); };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Status */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Pill color={isDue ? (overdue ? C.urgent : C.go) : p.status === "scheduled" ? C.hold : p.status === "dispensed" ? C.stop : C.textMuted}>
          {p.status.toUpperCase()}
        </Pill>
        {p.dueDate && <Pill color={C.paperEdge}>{p.dueDate}</Pill>}
        <Pill color={C.highlight}>SAR {p.netValue.toFixed(2)}</Pill>
      </div>

      {/* Info */}
      <div style={{ display: "grid", gap: 8 }}>
        {needsInfo ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <Pill color={C.urgent}>MISSING INFO</Pill>
              <span style={{ fontSize: 11, color: C.textMuted }}>Enter correct patient details</span>
            </div>
            <div>
              <label style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: C.textMuted, fontWeight: 800, display: "block", marginBottom: 4 }}>NAME</label>
              <input value={detailName} onChange={(e) => onNameChange(e.target.value)} placeholder="Patient name" style={{ width: "100%", background: C.ink, border: `1px solid ${C.panelBorder}`, borderRadius: 6, padding: "8px 10px", color: C.textPrimary, fontSize: 13, boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: C.textMuted, fontWeight: 800, display: "block", marginBottom: 4 }}>PHONE</label>
              <input value={detailPhone} onChange={(e) => onPhoneChange(e.target.value)} placeholder="Phone number" style={{ width: "100%", background: C.ink, border: `1px solid ${C.panelBorder}`, borderRadius: 6, padding: "8px 10px", color: C.textPrimary, fontSize: 13, boxSizing: "border-box" }} />
            </div>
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
        <p style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: C.textMuted, fontWeight: 800, margin: "0 0 8px" }}>BARCODES</p>
        <div style={{ background: C.paper, borderRadius: 6, padding: 8 }}>
          <p style={{ fontFamily: MONO, fontSize: 10, color: C.paperMuted, margin: "0 0 6px" }}>ID</p>
          <Barcode value={p.insuranceApproval} height={60} />
        </div>
        <div style={{ height: 8 }} />
        <div style={{ background: C.paper, borderRadius: 6, padding: 8 }}>
          <p style={{ fontFamily: MONO, fontSize: 10, color: C.paperMuted, margin: "0 0 6px" }}>REFERENCE</p>
          <Barcode value={p.membershipId} height={60} />
        </div>
      </div>

      {/* Notes */}
      <div>
        <p style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: C.textMuted, fontWeight: 800, margin: "0 0 8px" }}>NOTES</p>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Add notes about this prescription..."
          style={{ width: "100%", background: C.ink, border: `1px solid ${C.panelBorder}`, borderRadius: 8, padding: "10px 12px", color: C.textPrimary, fontSize: 13, boxSizing: "border-box" }}
        />
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            const patch: Partial<Prescription> = { notes };
            if (detailChanged) {
              patch.loyaltyName = detailName.trim();
              patch.loyaltyPhone = detailPhone.trim();
              patch.history = [...(p.history || []), { action: "info-updated", timestamp: nowISO(), details: `Name: ${detailName.trim()}, Phone: ${detailPhone.trim()}` }];
            }
            onAction(p.key, patch);
            showToast(detailChanged ? "Patient info & notes saved" : "Notes saved");
            setDetailChanged(false);
          }}
          style={{ marginTop: 8, width: "100%", background: detailChanged ? C.highlight : C.go, color: "#0F1A18", border: "none", borderRadius: 8, padding: "10px 0", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
        >
          <Save size={14} /> {detailChanged ? "Save Patient Info & Notes" : "Save Notes"}
        </motion.button>
      </div>

      {/* History */}
      {p.history && p.history.length > 0 && (
        <div>
          <p style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: C.textMuted, fontWeight: 800, margin: "0 0 8px" }}>ACTIVITY HISTORY</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {p.history.map((h, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", background: C.ink, borderRadius: 6 }}>
                <Clock size={12} color={C.textMuted} />
                <span style={{ fontSize: 11, color: C.textMuted }}>{new Date(h.timestamp).toLocaleString()}</span>
                <span style={{ fontSize: 11, fontWeight: 600 }}>{h.action}</span>
                {h.details && <span style={{ fontSize: 10, color: C.paperMuted }}>{h.details}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {p.status !== "queue" && (
          <motion.button whileTap={{ scale: 0.97 }} onClick={() => { SFX.play("pop"); onAction(p.key, { status: "queue", dueDate: undefined }); showToast("Returned to queue"); onClose(); }} style={{ background: C.panel, border: `1px solid ${C.panelBorder}`, color: C.textPrimary, borderRadius: 8, padding: "10px 0", fontWeight: 700, cursor: "pointer" }}>
            Return to Queue
          </motion.button>
        )}
        {p.status !== "dispensed" && (
          <motion.button whileTap={{ scale: 0.97 }} onClick={() => { SFX.play("swipe"); onAction(p.key, { status: "dispensed", history: [...(p.history || []), { action: "dispensed", timestamp: nowISO() }] }); showToast("Marked as dispensed"); onClose(); }} style={{ background: C.stop, border: "none", color: "#fff", borderRadius: 8, padding: "10px 0", fontWeight: 700, cursor: "pointer" }}>
            Mark Dispensed
          </motion.button>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0", borderBottom: `1px solid ${C.panelBorder}` }}>
      <span style={{ fontSize: 11, color: C.textMuted }}>{label}</span>
      <span style={{ fontFamily: MONO, fontSize: 12, color: C.textPrimary, textAlign: "right" }}>{value}</span>
    </div>
  );
}



/* ==================================================================== */
/*  Onboarding Overlay                                                   */
/* ==================================================================== */
function Onboarding({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const steps = [
    { icon: Home, title: "Welcome to RX Tracker", desc: "A thermal-label inspired prescription refill queue for pharmacy branch 558." },
    { icon: ScanLine, title: "Scan Barcodes", desc: "Use the Scan tab to process prescriptions. Show barcodes to your scanner, then swipe to mark actions." },
    { icon: ListChecks, title: "Track Due Refills", desc: "The Due tab shows refills that need attention. Send WhatsApp reminders or mark them dispensed." },
    { icon: Zap, title: "Keyboard Shortcuts", desc: "Press 1-4 for tabs, Space to advance, arrow keys for actions, / to search, ? for help." },
  ];
  const s = steps[step];
  const Icon = s.icon;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ position: "fixed", inset: 0, background: "rgba(18,22,28,0.95)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
    >
      <motion.div
        key={step}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        style={{ maxWidth: 340, width: "100%", textAlign: "center" }}
      >
        <div style={{ width: 72, height: 72, borderRadius: 20, background: C.panel, border: `1px solid ${C.panelBorder}`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
          <Icon size={32} color={C.go} />
        </div>
        <h2 style={{ fontFamily: MONO, fontSize: 20, fontWeight: 700, margin: "0 0 10px" }}>{s.title}</h2>
        <p style={{ color: C.textMuted, fontSize: 14, lineHeight: 1.6, margin: "0 0 28px" }}>{s.desc}</p>

        {/* Dots */}
        <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 24 }}>
          {steps.map((_, i) => (
            <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: i === step ? C.go : C.panelBorder, transition: "background 0.2s" }} />
          ))}
        </div>

        {/* Buttons */}
        <div style={{ display: "flex", gap: 10 }}>
          {step > 0 && (
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => setStep((s) => s - 1)} style={{ flex: 1, background: C.panel, border: `1px solid ${C.panelBorder}`, color: C.textPrimary, borderRadius: 10, padding: "12px 0", fontWeight: 700, cursor: "pointer" }}>
              Back
            </motion.button>
          )}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => step < steps.length - 1 ? setStep((s) => s + 1) : onComplete()}
            style={{ flex: 1, background: C.go, color: "#0F1A18", border: "none", borderRadius: 10, padding: "12px 0", fontWeight: 700, cursor: "pointer" }}
          >
            {step < steps.length - 1 ? "Next" : "Get Started"}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ==================================================================== */
/*  Network Status Indicator                                             */
/* ==================================================================== */
function NetworkStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  if (online) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ position: "fixed", top: 0, left: 0, right: 0, background: C.urgent, color: "#fff", textAlign: "center", padding: "6px 0", fontSize: 12, fontWeight: 700, zIndex: 150, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
    >
      <WifiOff size={14} /> You are offline · Changes will sync when connection is restored
    </motion.div>
  );
}

/* ==================================================================== */
/*  Main App                                                             */
/* ==================================================================== */
export default function App() {
  const [store, setStore] = useState<AppStore | null>(null);
  const [tab, setTab] = useState("home");
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const ghostTimers = useRef<Record<string, NodeJS.Timeout>>({});
  const searchRef = useRef<HTMLInputElement>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => { loadStore().then((s) => { setStore(s); setShowOnboarding(!s.lastSync && Object.keys(s.prescriptions).length === 0); }); }, []);

  // Cleanup timers
  useEffect(() => () => { Object.values(ghostTimers.current).forEach(clearTimeout); }, []);

  // Persist
  const persist = useCallback((next: AppStore) => { setStore(next); saveStore(next); }, []);

  // Auto-due date checker
  useEffect(() => {
    if (!store) return;
    const today = todayISO();
    let changed = false;
    const next = { ...store, prescriptions: { ...store.prescriptions } };
    Object.values(next.prescriptions).forEach((p) => {
      if (p.status === "scheduled" && p.dueDate && p.dueDate <= today) {
        next.prescriptions[p.key] = { ...p, status: "due", history: [...(p.history || []), { action: "auto-due", timestamp: nowISO(), details: `Due date ${p.dueDate} reached` }] };
        changed = true;
      }
    });
    if (changed) persist(next);
  }, [store?.prescriptions && Object.keys(store.prescriptions).length]);

  // Auto-sync timer
  useEffect(() => {
    if (!store || !store.settings.autoSyncInterval || !store.sheetUrl) return;
    const ms = store.settings.autoSyncInterval * 60 * 1000;
    const iv = setInterval(() => { handleSync(); }, ms);
    return () => clearInterval(iv);
  }, [store?.settings.autoSyncInterval, store?.sheetUrl]);

  // Keyboard shortcuts
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key === "Escape") (e.target as HTMLElement).blur();
        return;
      }
      if (e.key === "1") setTab("home");
      if (e.key === "2") setTab("scan");
      if (e.key === "3") setTab("due");

      if (e.key === "/") { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === "?") { /* toggle shortcuts - handled in home screen */ }
      if (e.key === "u" || e.key === "U") { undoLatestGhost(); }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Swipe between tabs
  function onTouchStartNav(e: React.TouchEvent) { touchStartX.current = e.touches[0].clientX; touchStartY.current = e.touches[0].clientY; }
  function onTouchEndNav(e: React.TouchEvent) {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;
    if (Math.abs(dx) < 80 || Math.abs(dy) > Math.abs(dx)) return;
    const tabs = ["home", "scan", "due"];
    const idx = tabs.indexOf(tab);
    if (dx < 0 && idx < tabs.length - 1) setTab(tabs[idx + 1]);
    if (dx > 0 && idx > 0) setTab(tabs[idx - 1]);
  }

  const all = store ? Object.values(store.prescriptions) : [];
  const queue = all.filter((p) => p.status === "queue").sort((a, b) => b.netValue - a.netValue);
  const due = all.filter((p) => p.status === "due");
  const scheduled = all.filter((p) => p.status === "scheduled");
  const dispensed = all.filter((p) => p.status === "dispensed");
  const today = todayISO();
  const overdueCount = due.filter((p) => p.dueDate && p.dueDate < today).length;

  if (!store) {
    return (
      <div style={{ minHeight: "100vh", background: C.ink, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <RefreshCw className="animate-spin" size={26} color={C.go} />
      </div>
    );
  }

  SFX.enabled = store.settings.soundEnabled;

  async function handleSync() {
    if (!store) return;
    if (!store.sheetUrl) { setSyncMsg("Add a Google Sheet CSV link first."); return; }
    setSyncing(true); setSyncMsg("");
    try {
      const res = await fetch(store.sheetUrl);
      if (!res.ok) throw new Error("Fetch failed: " + res.status);
      const text = await res.text();
      mergeParsed(parseCsvToPrescriptions(text));
    } catch (e: any) {
      setSyncMsg(`Sync failed: ${e.message || "network error"}. Try "Paste CSV" instead.`);
    } finally { setSyncing(false); }
  }

  function mergeParsed(parsed: any[]) {
    if (!store) return;
    const next: AppStore = { ...store, prescriptions: { ...store.prescriptions }, lastSync: nowISO() };
    let added = 0;
    let duplicates = 0;
    parsed.forEach((p) => {
      if (next.prescriptions[p.key]) {
        duplicates++;
      } else {
        next.prescriptions[p.key] = { ...p, status: "queue", createdAt: nowISO(), history: [{ action: "imported", timestamp: nowISO() }] };
        added++;
      }
    });
    persist(next);
    setSyncMsg(added > 0 ? `Synced — ${added} new prescription${added === 1 ? "" : "s"} added.${duplicates > 0 ? ` ${duplicates} skipped (already exists).` : ""}` : `Synced — no new prescriptions.${duplicates > 0 ? ` ${duplicates} duplicates skipped.` : ""}`);
  }

  function updateSheetUrl(url: string) {
    if (!store) return;
    persist({ ...store, sheetUrl: url });
  }

  const GHOST_LIFETIME = 6000;
  const ACTION_LABELS: Record<string, string> = { due: "Marked due today", dispensed: "Dispensed — closed", scheduled: "Rescheduled", queue: "Returned to queue" };

  function setStatus(key: string, patch: Partial<Prescription>) {
    if (!store) return;
    const p = store.prescriptions[key];
    if (!p) return;
    const prevState = JSON.parse(JSON.stringify(p));
    persist({ ...store, prescriptions: { ...store.prescriptions, [key]: { ...p, ...patch } } });

    const id = `${key}-${Date.now()}`;
    const label = ACTION_LABELS[patch.status || "updated"] || "Updated";
    setGhosts((g) => [...g.slice(-1), { id, key, prevState, label, name: p.loyaltyName }]);
    ghostTimers.current[id] = setTimeout(() => {
      setGhosts((g) => g.filter((gh) => gh.id !== id));
      delete ghostTimers.current[id];
    }, GHOST_LIFETIME);
  }

  function undoGhost(ghost: Ghost) {
    if (!ghost.prevState || !store) return;
    const next: AppStore = { ...store, prescriptions: { ...store.prescriptions, [ghost.key]: ghost.prevState } };
    persist(next);
    setGhosts((g) => g.filter((gh) => gh.id !== ghost.id));
    clearTimeout(ghostTimers.current[ghost.id]);
    delete ghostTimers.current[ghost.id];
  }

  function undoLatestGhost() {
    const g = ghosts[ghosts.length - 1];
    if (g) undoGhost(g);
  }

  function dismissGhost(id: string) {
    setGhosts((g) => g.filter((gh) => gh.id !== id));
    clearTimeout(ghostTimers.current[id]);
    delete ghostTimers.current[id];
  }

  function exportData() {
    if (!store) return;
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `rx-tracker-backup-${todayISO()}.json`; a.click();
    URL.revokeObjectURL(url);
  }
  function importData(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        if (!parsed.prescriptions) throw new Error("invalid file");
        persist({ ...parsed, settings: { ...emptySettings(), ...parsed.settings } });
        setSyncMsg("Backup restored.");
      } catch (e) { setSyncMsg("Could not read that file."); }
    };
    reader.readAsText(file);
  }
  function clearAll() {
    if (!store) return;
    if (!store.settings.confirmActions || window.confirm("Erase all local prescription data? This cannot be undone.")) {
      persist(emptyStore());
      setSyncMsg("All data erased.");
    }
  }

  return (
    <ToastProvider>
      <div
        style={{ minHeight: "100vh", background: C.ink, color: C.textPrimary, display: "flex", flexDirection: "column", fontFamily: SANS }}
        onTouchStart={onTouchStartNav}
        onTouchEnd={onTouchEndNav}
      >
        <NetworkStatus />
        <div style={{ flex: 1, overflowY: "auto", paddingBottom: 96 }}>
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
                  syncing={syncing} syncMsg={syncMsg} onUrlChange={updateSheetUrl} onSync={handleSync}
                  onPasteSync={(text) => text.trim() && mergeParsed(parseCsvToPrescriptions(text))}
                  onExport={exportData} onImportClick={() => fileInputRef.current?.click()} onClearAll={clearAll}
                  onNavigate={setTab}
                />
              )}
              {tab === "scan" && <ScanScreen queue={queue} onAction={setStatus} />}
              {tab === "due" && <DueScreen items={[...due, ...scheduled]} onAction={setStatus} />}

            </motion.div>
          </AnimatePresence>
        </div>

        <input ref={fileInputRef} type="file" accept="application/json" style={{ display: "none" }} onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />

        <GhostStack ghosts={ghosts} onUndo={undoGhost} onDismiss={dismissGhost} lifetime={GHOST_LIFETIME} />
        <BottomNav tab={tab} setTab={setTab} queueCount={queue.length} dueCount={due.length} overdueCount={overdueCount} />

        {/* Onboarding */}
        <AnimatePresence>
          {showOnboarding && <Onboarding onComplete={() => setShowOnboarding(false)} />}
        </AnimatePresence>
      </div>
    </ToastProvider>
  );
}
