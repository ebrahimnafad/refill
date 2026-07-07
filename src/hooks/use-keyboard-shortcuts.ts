import { useEffect, useRef, type RefObject } from "react";

export function useKeyboardShortcuts(
  searchRef: RefObject<HTMLInputElement | null>,
  setTab: (tab: string) => void,
  undoLatestGhost: () => void
) {
  const undoRef = useRef(undoLatestGhost);

  useEffect(() => { undoRef.current = undoLatestGhost; }, [undoLatestGhost]);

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
      if (e.key === "u" || e.key === "U") { undoRef.current(); }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [searchRef, setTab]);
}
