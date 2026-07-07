function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadJson(data: object): void {
  const json = JSON.stringify(data, null, 2);
  const filename = `rx-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
  triggerDownload(new Blob([json], { type: "application/json" }), filename);
}

export function downloadCsv(headers: string[], rows: string[][], filename: string): void {
  const esc = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
  const csv = [headers.join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  triggerDownload(new Blob([csv], { type: "text/csv" }), filename);
}
