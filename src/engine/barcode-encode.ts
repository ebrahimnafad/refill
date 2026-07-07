export interface BarcodeElement {
  readonly width: number;
  readonly level: 0 | 1;
}

export interface EncodedBarcode {
  readonly elements: readonly BarcodeElement[];
  readonly checkDigit: number;
  readonly inputText: string;
}

export class EncodingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EncodingError";
  }
}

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

function sanitizeForBarcode(raw: unknown) {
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
  return { symbols: [START_B, ...values, check, STOP], checkDigit: check, inputText: clean };
}

export function encodeBarcode(text: string): EncodedBarcode {
  const { symbols, checkDigit, inputText } = code128Symbols(text);
  const elements: BarcodeElement[] = [];
  symbols.forEach((sym) => {
    const widths = C128_WIDTHS[sym].split("").map(Number);
    widths.forEach((w, i) => elements.push({ width: w, level: (i % 2 === 0 ? 1 : 0) as 0 | 1 }));
  });
  elements.push({ width: 2, level: 1 });
  return { elements, checkDigit, inputText };
}
