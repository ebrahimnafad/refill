import { Minimize2, Maximize2 } from "lucide-react";
import { C } from "../theme/tokens";
import { encodeBarcode } from "./barcode-encode";
import type { EncodedBarcode } from "./barcode-encode";

// eslint-disable-next-line react-refresh/only-export-components
export { encodeBarcode };
export type { EncodedBarcode };

export function BarcodeSVG({ encoded, height = 84, color, fullscreen = false, onToggleFullscreen }: {
  encoded: EncodedBarcode;
  height?: number;
  color?: string;
  fullscreen?: boolean;
  onToggleFullscreen?: () => void;
}) {
  const barColor = color || C.inkPrint;
  const totalModules = encoded.elements.reduce((s, e) => s + e.width, 0);
  const quiet = 10;
  const viewW = totalModules + quiet * 2;
  const elements = encoded.elements.reduce<{ width: number; level: 0 | 1; x: number }[]>((acc, e) => {
    const x = acc.length > 0 ? acc[acc.length - 1].x + acc[acc.length - 1].width : quiet;
    acc.push({ width: e.width, level: e.level, x });
    return acc;
  }, []);
  return (
    <div className="relative w-full">
      {onToggleFullscreen && (
        <button
          onClick={onToggleFullscreen}
          className="absolute -top-5 right-0 z-[5] cursor-pointer border-none bg-none p-1 text-paper-muted"
          aria-label={fullscreen ? "Minimize barcode" : "Fullscreen barcode"}
        >
          {fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
      )}
      <svg viewBox={`0 0 ${viewW} ${height}`} width="100%" height={height} preserveAspectRatio="none" role="img" aria-label={`Barcode ${encoded.inputText}`}>
        <rect x="0" y="0" width={viewW} height={height} fill={C.paper} />
        {elements.map((e) => e.level === 1 ? <rect key={e.x} x={e.x} y={0} width={e.width} height={height} fill={barColor} /> : null)}
      </svg>
      <div className="mt-1 text-center font-mono font-bold tracking-[0.25em] text-ink-print" style={{ fontSize: fullscreen ? 20 : 15 }}>
        {encoded.inputText}
      </div>
    </div>
  );
}
