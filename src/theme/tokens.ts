export const C = {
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

export const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";
export const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
