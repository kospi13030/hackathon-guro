const nf = (digits: number) => new Intl.NumberFormat("ko-KR", { maximumFractionDigits: digits, minimumFractionDigits: digits });

/** 억원 → "1,234억원" / "28.24조원" */
export function formatEok(v: number | null | undefined): string {
  if (v == null) return "—";
  const abs = Math.abs(v);
  if (abs >= 10000) return `${nf(2).format(v / 10000)}조원`;
  return `${nf(abs >= 100 ? 0 : 1).format(v)}억원`;
}

/** 백만원 → 억원 표기 */
export const formatMillion = (v: number | null | undefined) => (v == null ? "—" : formatEok(v / 100));

/** 소수 → "12.3%" */
export function formatPct(v: number | null | undefined, digits = 1): string {
  if (v == null) return "—";
  return `${nf(digits).format(v * 100)}%`;
}

/** 거래금액(억원, 정수) */
export const formatAmount = (v: number) => `${nf(0).format(v)}억원`;

export type Unit = "eok" | "pct" | "pct0";

/** 단위별 표기. short: 그래프 점 위처럼 좁은 자리(조 · 억, % 소수 1자리) */
export function formatUnit(v: number | null | undefined, unit: Unit, short = false): string {
  if (v == null) return "—";
  if (unit === "pct") return formatPct(v);
  if (unit === "pct0") return formatPct(v, 0);
  if (!short) return formatEok(v);
  const abs = Math.abs(v);
  if (abs >= 10000) return `${nf(abs >= 100000 ? 0 : 1).format(v / 10000)}조`;
  return `${nf(0).format(v)}억`;
}
