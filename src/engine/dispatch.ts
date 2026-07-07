import type { Prescription } from "../types/prescription";
import { appendHistory } from "./helpers";
import { SFX } from "./sound";

export function dispatchDispensed(
  item: Prescription,
  onAction: (key: string, patch: Partial<Prescription>) => void,
  toast: (msg: string, type?: "success" | "error" | "info") => void,
) {
  SFX.play("swipe");
  onAction(item.key, { status: "dispensed", history: appendHistory(item, "dispensed") });
  toast(`${item.loyaltyName} marked as dispensed`, "success");
}
