import Papa from "papaparse";
import type { Prescription } from "../types/prescription";

interface RowAccum {
  key: string;
  insuranceApproval: string;
  membershipId: string;
  loyaltyName: string;
  loyaltyPhone: string;
  descriptions: string[];
  netValue: number;
  firstSeenDate: string;
}

function num(v: unknown) {
  if (v === undefined || v === null) return 0;
  const n = parseFloat(String(v).replace(/,/g, "").trim());
  return isNaN(n) ? 0 : n;
}

type ParsedPrescription = Omit<Prescription, "status" | "dueDate" | "notes" | "history" | "createdAt">;

export function parseCsvToPrescriptions(csvText: string): ParsedPrescription[] {
  const { data } = Papa.parse(csvText, { header: true, skipEmptyLines: true });
  const map: Record<string, RowAccum> = {};
  const order: string[] = [];
  for (const row of data as Record<string, string>[]) {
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

export function parseVipCsvToPrescriptions(csvText: string): ParsedPrescription[] {
  const { data } = Papa.parse(csvText, { header: true, skipEmptyLines: true });
  const map: Record<string, RowAccum> = {};
  const order: string[] = [];
  for (const row of data as Record<string, string>[]) {
    const insuranceApproval = (row["Patient National Id"] || "").toString().trim();
    const membershipId = (row["Reference Number"] || "").toString().trim();
    if (!insuranceApproval || !membershipId) continue;
    if (!/^\d/.test(insuranceApproval)) continue;
    const key = `${insuranceApproval}|${membershipId}`;
    const description = (row["Generic name"] || "").toString().trim();
    const loyaltyPhone = (row["Patient Contact Number"] || "").toString().replace(/\D/g, "");
    if (!map[key]) {
      map[key] = { key, insuranceApproval, membershipId, loyaltyName: "", loyaltyPhone, descriptions: [], netValue: 0, firstSeenDate: "" };
      order.push(key);
    }
    const p = map[key];
    if (description && !p.descriptions.includes(description)) p.descriptions.push(description);
  }
  return order.map((k) => ({ ...map[k], source: "vip" as const }));
}
