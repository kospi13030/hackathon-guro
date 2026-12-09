import data from "@/data/clients.json";

export type Verdict = "양호" | "주의" | "위험";

export interface Company {
  corpCode: string;
  stockCode: string;
  name: string;
  index: string | null;
  market: string | null;
  ceo: string | null;
  industryCode: string | null;
  fiscalMonth: string | null;
  basis: string | null;
  latestYear: number | null;
  status: string | null;
  dartUrl: string | null;
  trade: { amount: number; rank: number | null; share: number | null; cumulativeShare: number | null };
  /** 최근 사업연도. 금액은 억원, 비율은 소수(0.1 = 10%) */
  latest: {
    revenue: number | null;
    operatingIncome: number | null;
    netIncome: number | null;
    totalAssets: number | null;
    totalEquity: number | null;
    revenueGrowth: number | null;
    revenueCagr4y: number | null;
    operatingMargin: number | null;
    netMargin: number | null;
    debtRatio: number | null;
    currentRatio: number | null;
    equityRatio: number | null;
    roe: number | null;
    roa: number | null;
    operatingCashFlow: number | null;
    freeCashFlow: number | null;
  };
  verdicts: {
    growth: Verdict | null;
    profitability: Verdict | null;
    stability: Verdict | null;
    cashFlow: Verdict | null;
  };
  cashFlowType: string | null;
  sheetSegment: { group: number | null; name: string | null; score: number | null } | null;
  weakPoints: string | null;
  /** 금액 백만원 */
  financials: {
    year: number;
    basis: string | null;
    revenue: number | null;
    operatingIncome: number | null;
    netIncome: number | null;
    totalAssets: number | null;
    totalLiabilities: number | null;
    totalEquity: number | null;
    currentAssets: number | null;
    currentLiabilities: number | null;
    capitalStock: number | null;
    revenueGrowth: number | null;
    operatingMargin: number | null;
    netMargin: number | null;
    debtRatio: number | null;
    currentRatio: number | null;
    equityRatio: number | null;
    roe: number | null;
    roa: number | null;
  }[];
  /** 금액 백만원 */
  cashFlows: {
    year: number;
    operating: number | null;
    investing: number | null;
    financing: number | null;
    capex: number | null;
    freeCashFlow: number | null;
    endingCash: number | null;
    verdict: Verdict | null;
    type: string | null;
  }[];
  risks: { year: number | null; area: string | null; severity: string | null; message: string | null }[];
}

export interface ClientData {
  source: { diagnosisFile: string; tradeFile: string; generatedNote: string | null };
  notes: string[];
  companies: Company[];
}

export const clientData = data as ClientData;

// ---------- 진단 5그룹 ----------

export type SegmentId = 1 | 2 | 3 | 4 | 5;

export interface Segment {
  id: SegmentId;
  name: string;
  color: string;
  criteria: string;
  action: string;
}

/** design.md 2-2절 — 라임 · 옅은 라임 · 회색 · 노랑 · 빨강 */
export const SEGMENTS: Record<SegmentId, Segment> = {
  1: { id: 1, name: "최우량", color: "#a3e635", criteria: "8점", action: "거래 확대 · 장기 계약 제안" },
  2: { id: 2, name: "우량", color: "#d9f99d", criteria: "7점", action: "거래 유지 · 확대 검토" },
  3: { id: 3, name: "보통", color: "#9aa39e", criteria: "5 ~ 6점", action: "정기 점검 · 수요 변화 관찰" },
  4: { id: 4, name: "주의", color: "#fbbf24", criteria: "3 ~ 4점 또는 위험 1개", action: "결제 조건 · 채권 회수 관리" },
  5: { id: 5, name: "위험", color: "#f87171", criteria: "0 ~ 2점 또는 위험 2개 이상", action: "거래 조건 점검 · 담보 · 선급 검토" },
};

export const VERDICT_COLOR: Record<Verdict, string> = {
  양호: "#a3e635",
  주의: "#fbbf24",
  위험: "#f87171",
};

export const AREAS = [
  { key: "growth", label: "성장성" },
  { key: "profitability", label: "수익성" },
  { key: "stability", label: "안정성" },
  { key: "cashFlow", label: "현금흐름" },
] as const;

const POINTS: Record<Verdict, number> = { 양호: 2, 주의: 1, 위험: 0 };

/** 성장성 · 수익성 · 안정성 · 현금흐름을 양호 2 · 주의 1 · 위험 0으로 더한다(8점). 위험 1개면 최대 4그룹, 2개 이상이면 5그룹 */
export function segmentOf(c: Company): { segment: Segment; score: number; weak: string } {
  const vs = AREAS.map((a) => ({ label: a.label, v: c.verdicts[a.key] ?? "주의" }));
  const score = vs.reduce((s, x) => s + POINTS[x.v], 0);
  const danger = vs.filter((x) => x.v === "위험").length;

  let id: SegmentId = score === 8 ? 1 : score === 7 ? 2 : score >= 5 ? 3 : score >= 3 ? 4 : 5;
  if (danger >= 2) id = 5;
  else if (danger === 1 && id < 4) id = 4;

  const weakList = vs.filter((x) => x.v !== "양호").map((x) => `${x.label} ${x.v}`);
  return { segment: SEGMENTS[id], score, weak: weakList.length ? weakList.join(" · ") : "네 항목 모두 양호" };
}

// ---------- 조회 ----------

export interface MapCompany {
  corpCode: string;
  name: string;
  shortName: string;
  index: string | null;
  amount: number;
  revenue: number | null;
  operatingMargin: number | null;
  debtRatio: number | null;
  operatingCashFlow: number | null;
  freeCashFlow: number | null;
  cashFlowVerdict: Verdict | null;
  cashFlowType: string | null;
  segment: SegmentId;
  score: number;
  weak: string;
}

/** 회사명의 (주) · 주식회사 표기를 뺀 짧은 이름 */
export const shortName = (name: string) => name.replace(/\(주\)|주식회사|㈜/g, "").trim();

function toMapCompany(c: Company): MapCompany {
  const { segment, score, weak } = segmentOf(c);
  return {
    corpCode: c.corpCode,
    name: c.name,
    shortName: shortName(c.name),
    index: c.index,
    amount: c.trade.amount,
    revenue: c.latest.revenue,
    operatingMargin: c.latest.operatingMargin,
    debtRatio: c.latest.debtRatio,
    operatingCashFlow: c.latest.operatingCashFlow,
    freeCashFlow: c.latest.freeCashFlow,
    cashFlowVerdict: c.verdicts.cashFlow,
    cashFlowType: c.cashFlowType,
    segment: segment.id,
    score,
    weak,
  };
}

/** 거래 고객(거래금액 큰 순) · 공략대상(거래 없음, 잉여현금흐름 큰 순 — 값 없으면 뒤로) */
export function getMapData() {
  const all = clientData.companies.map(toMapCompany);
  const traded = all
    .filter((c) => c.amount > 0)
    .sort((a, b) => b.amount - a.amount || (b.revenue ?? 0) - (a.revenue ?? 0));
  const prospects = all
    .filter((c) => c.amount <= 0)
    .sort((a, b) => (b.freeCashFlow ?? -Infinity) - (a.freeCashFlow ?? -Infinity));
  const totalAmount = traded.reduce((s, c) => s + c.amount, 0);
  return { traded, prospects, totalAmount };
}

export const getCompany = (corpCode: string) => clientData.companies.find((c) => c.corpCode === corpCode);

export const allCorpCodes = () => clientData.companies.map((c) => c.corpCode);
