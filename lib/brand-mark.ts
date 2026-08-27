export const BRAND_ORANGE = "#C54B33";
export const BRAND_INK = "#1F2C35";
export const MARK_VIEWBOX = "0 0 88 88";

/** Filled sheet with dog-ear crease and 3×3 grid knockouts (evenodd). */
export const MARK_SHEET_D = [
  "M31 12h20l12 12v33a7 7 0 0 1-7 7H31a7 7 0 0 1-7-7V19a7 7 0 0 1 7-7z",
  "M50.2 13.6h2.05v8.55h8.55v2.05H50.2z",
  "M37.7 30.5h1.45v26.6h-1.45z",
  "M48.7 30.5h1.45v26.6h-1.45z",
  "M28.9 38.5h29.7v1.45H28.9z",
  "M28.9 48.5h29.7v1.45H28.9z",
].join("");

export function sparklePath(cx: number, cy: number, r: number, inner = 0.22) {
  const ir = r * inner;
  return [
    `M${cx} ${cy - r}`,
    `L${cx + ir} ${cy - ir}`,
    `L${cx + r} ${cy}`,
    `L${cx + ir} ${cy + ir}`,
    `L${cx} ${cy + r}`,
    `L${cx - ir} ${cy + ir}`,
    `L${cx - r} ${cy}`,
    `L${cx - ir} ${cy - ir}`,
    "Z",
  ].join(" ");
}

export const MARK_SPARKLE_D = `${sparklePath(72.4, 30.6, 5.8)} ${sparklePath(79.6, 43.4, 3.7)}`;

export const MARK_MOTION = [
  { x: 6.5, y: 24.2, w: 14.8 },
  { x: 4.2, y: 35.6, w: 17.2 },
  { x: 7.8, y: 47, w: 13.5 },
  { x: 5.2, y: 58.2, w: 16.2 },
] as const;
