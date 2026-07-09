import type { AppStore, Prescription } from "../types/prescription";
import { todayISO } from "../engine/helpers";

export function selectAll(store: AppStore | null): Prescription[] {
  return store ? Object.values(store.prescriptions) : [];
}

export function selectByStatus(store: AppStore | null, status: Prescription["status"]): Prescription[] {
  return selectAll(store).filter((p) => p.status === status);
}

export function selectQueueByValue(store: AppStore | null): Prescription[] {
  return selectByStatus(store, "queue").sort((a, b) => b.netValue - a.netValue);
}

export function selectDue(store: AppStore | null): Prescription[] {
  return selectByStatus(store, "due");
}

export function selectScheduled(store: AppStore | null): Prescription[] {
  return selectByStatus(store, "scheduled");
}

export function selectDispensed(store: AppStore | null): Prescription[] {
  return selectByStatus(store, "dispensed");
}

export function selectNotified(store: AppStore | null): Prescription[] {
  return selectByStatus(store, "notified");
}

export function selectOverdueCount(store: AppStore | null): number {
  const today = todayISO();
  return selectDue(store).filter((p) => p.dueDate && p.dueDate < today).length;
}
