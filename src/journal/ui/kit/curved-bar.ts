/**
 * Outline of the bottom bar after Pilvento: a flat top with the same rounded corner at both ends,
 * and one smooth, symmetric bump centred on the selected tab. Each half of the bump is a cubic
 * curve with flat tangents at the shoulders and the peak, so it blends into the flat bar top.
 * The bump is kept clear of the rounded corners, so on the first and last tab it never runs off.
 */
export type BarShape = { width: number; height: number; bump: number; bumpWidth: number; radius: number };

export const BAR_SHAPE = { bump: 18, bumpWidth: 84, radius: 16 } as const;
/** Side padding inside the bar, so the first and last tabs sit far enough in for a full bump. */
export const BAR_INSET = 14;

/** Where the bump's centre may sit: far enough in that its shoulders start after the corners. */
export function clampBumpX(cx: number, s: Pick<BarShape, "width" | "bumpWidth" | "radius">) {
  const min = s.radius + s.bumpWidth / 2;
  const max = s.width - s.radius - s.bumpWidth / 2;
  return min > max ? s.width / 2 : Math.min(max, Math.max(min, cx));
}

/** SVG path for the bar. y = 0 is the top of the bump; the bar's flat top sits at y = bump. */
export function barPath(cxRaw: number, s: BarShape): string {
  const { width: w, height: h, bump: b, bumpWidth: bw, radius: r } = s;
  const cx = clampBumpX(cxRaw, s);
  const top = b;
  const x0 = cx - bw / 2;
  const x1 = cx + bw / 2;
  const k = bw * 0.28; // handle length: wide, soft shoulders
  const f = (n: number) => Math.round(n * 100) / 100;
  return [
    `M0 ${f(top + r)}`,
    `Q0 ${f(top)} ${f(r)} ${f(top)}`,
    `L${f(x0)} ${f(top)}`,
    `C${f(x0 + k)} ${f(top)} ${f(cx - k)} 0 ${f(cx)} 0`,
    `C${f(cx + k)} 0 ${f(x1 - k)} ${f(top)} ${f(x1)} ${f(top)}`,
    `L${f(w - r)} ${f(top)}`,
    `Q${f(w)} ${f(top)} ${f(w)} ${f(top + r)}`,
    `L${f(w)} ${f(h)}`,
    `L0 ${f(h)}`,
    "Z",
  ].join(" ");
}
