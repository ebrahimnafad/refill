import { useRef } from "react";

export function useSwipeTabs(tab: string, setTab: (t: string) => void) {
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  function onTouchStartNav(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  }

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

  return { onTouchStartNav, onTouchEndNav };
}
