import type { HistoryEntry } from "../types/prescription";

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function nowISO() {
  return new Date().toISOString();
}

export function toLocalPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length >= 9) return "0" + digits.slice(-9);
  return phone;
}

export function toInternationalPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("966")) return digits;
  const stripped = digits.replace(/^0+/, "");
  return "966" + stripped;
}

export function appendHistory(record: { history?: HistoryEntry[] }, action: string, details?: string): HistoryEntry[] {
  return [...(record.history || []), { action, timestamp: nowISO(), details }];
}

export function formatSAR(amount: number) {
  return `SAR ${amount.toFixed(2)}`;
}

export function digitsOnly(v: string) {
  return v.replace(/\D/g, "");
}

export function isPlaceholder(p: { loyaltyName: string; loyaltyPhone: string; source?: "vip" }) {
  return p.loyaltyName.toLowerCase().includes("non loyal") || p.loyaltyPhone === "12345" || (p.source === "vip" && !p.loyaltyName.trim());
}
