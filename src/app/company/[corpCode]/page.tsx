import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarChart } from "@/components/bar-chart";
import {
  AREAS,
  SEGMENTS,
  VERDICT_COLOR,
  allCorpCodes,
  clientData,
  getCompany,
  segmentOf,
  type Company,
  type Verdict,
} from "@/lib/clients";
import { formatAmount, formatEok, formatMillion, formatPct } from "@/lib/format";

export function generateStaticParams() {
  return allCorpCodes().map((corpCode) => ({ corpCode }));
}

export async function generateMetadata({ params }: PageProps<"/company/[corpCode]">): Promise<Metadata> {
  const { corpCode } = await params;
  const c = getCompany(corpCode);
  return { title: c ? `${c.name} 경영진단 · 오리온이엔씨` : "기업을 찾을 수 없음" };
}

// ---------- 판정 기준(설명 시트) ----------

type Level = Verdict | null;
const lt = (v: number | null, danger: number, warn?: number): Level =>
  v == null ? null : v < danger ? "위험" : warn != null && v < warn ? "주의" : null;

function indicators(c: Company) {
  const l = c.latest;
  return [
    { label: "매출 성장률", value: formatPct(l.revenueGrowth), level: lt(l.revenueGrowth, -0.1, 0.05), hint: "−10% 미만 위험 · 5% 미만 주의" },
    { label: "연평균 성장률(4년)", value: formatPct(l.revenueCagr4y), level: null, hint: "(최근 ÷ 4년 전)^(1/4) − 1" },
    { label: "영업이익률", value: formatPct(l.operatingMargin), level: lt(l.operatingMargin, 0, 0.05), hint: "0 미만 위험 · 5% 미만 주의" },
    { label: "순이익률", value: formatPct(l.netMargin), level: lt(l.netMargin, 0), hint: "당기순이익 ÷ 매출액" },
    {
      label: "부채비율",
      value: formatPct(l.debtRatio, 0),
      level: (l.debtRatio != null && l.debtRatio > 2 ? "위험" : null) as Level,
      hint: "200% 초과 위험",
    },
    { label: "유동비율", value: formatPct(l.currentRatio, 0), level: lt(l.currentRatio, 1), hint: "100% 미만 위험 신호" },
    { label: "자기자본비율", value: formatPct(l.equityRatio), level: null, hint: "자본총계 ÷ 자산총계" },
    { label: "ROE", value: formatPct(l.roe), level: lt(l.roe, 0), hint: "당기순이익 ÷ 자본총계" },
    { label: "ROA", value: formatPct(l.roa), level: lt(l.roa, 0), hint: "당기순이익 ÷ 자산총계" },
    { label: "영업현금흐름", value: formatEok(l.operatingCashFlow), level: lt(l.operatingCashFlow, 0), hint: "최근 사업연도" },
    { label: "잉여현금흐름(FCF)", value: formatEok(l.freeCashFlow), level: lt(l.freeCashFlow, 0), hint: "영업현금흐름 − 유형자산 취득" },
  ];
}

// ---------- 작은 조각 ----------

function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        {desc && <p className="text-xs text-muted">{desc}</p>}
      </div>
      {children}
    </section>
  );
}

function VerdictTag({ v }: { v: Verdict | null }) {
  if (!v) return <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs text-muted">확인 필요</span>;
  const color = VERDICT_COLOR[v];
  return (
    <span
      className="whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{ color, background: `${color}26` }}
    >
      {v}
    </span>
  );
}

const cell = "num px-3 py-2 text-right";

// ---------- 페이지 ----------

export default async function CompanyPage({ params }: PageProps<"/company/[corpCode]">) {
  const { corpCode } = await params;
  const c = getCompany(corpCode);
  if (!c) notFound();

  const { segment, score, weak } = segmentOf(c);
  const traded = c.trade.amount > 0;
  const years = c.financials.map((f) => f.year);
  const cashYears = c.cashFlows.map((f) => f.year);
  const eok = (v: number | null) => (v == null ? null : v / 100); // 백만원 → 억원

  const areaDetail: Record<(typeof AREAS)[number]["key"], string> = {
    growth: `매출 성장률 ${formatPct(c.latest.revenueGrowth)} · 4년 연평균 ${formatPct(c.latest.revenueCagr4y)}`,
    profitability: `영업이익률 ${formatPct(c.latest.operatingMargin)} · 순이익률 ${formatPct(c.latest.netMargin)}`,
    stability: `부채비율 ${formatPct(c.latest.debtRatio, 0)} · 유동비율 ${formatPct(c.latest.currentRatio, 0)}`,
    cashFlow: c.cashFlowType ?? "—",
  };

  const info: [string, string | null][] = [
    ["구분", c.index],
    ["시장", c.market],
    ["종목코드", c.stockCode],
    ["업종코드", c.industryCode],
    ["대표자", c.ceo],
    ["결산월", c.fiscalMonth],
    ["재무기준", c.basis],
    ["최근 사업연도", c.latestYear ? String(c.latestYear) : null],
  ];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-5 py-8 sm:px-8">
      {/* 1. 상단 바 */}
      <header className="flex flex-col gap-4">
        <Link
          href="/"
          className="inline-flex min-h-11 w-fit items-center rounded-xl border border-line px-4 text-sm font-semibold text-accent transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent"
        >
          ← 고객 지도로
        </Link>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{c.name}</h1>
          <span className="pb-1 text-sm text-muted">경영진단</span>
        </div>
        <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {info.map(([k, v]) => (
            <div key={k} className="flex gap-1.5">
              <dt className="text-muted">{k}</dt>
              <dd className="text-ink">{v ?? "—"}</dd>
            </div>
          ))}
        </dl>
      </header>

      {/* 2. 진단 요약 */}
      <section
        className="grid gap-4 rounded-2xl border p-5 sm:grid-cols-[auto_1fr_auto] sm:items-center"
        style={{ borderColor: `${segment.color}66`, background: `linear-gradient(120deg, ${segment.color}1a, transparent 60%)` }}
      >
        <div className="flex items-center gap-4">
          <div
            className="grid size-20 shrink-0 place-items-center rounded-full text-center"
            style={{ boxShadow: `0 0 0 2px ${segment.color}, 0 0 28px ${segment.color}66` }}
          >
            <div>
              <div className="text-2xl font-bold" style={{ color: segment.color }}>
                {segment.id}
              </div>
              <div className="text-[11px] text-ink">{segment.name}</div>
            </div>
          </div>
          <div>
            <p className="text-xs text-muted">진단 5그룹 점수</p>
            <p className="num text-2xl font-bold text-ink">
              {score}
              <span className="text-base text-muted"> / 8</span>
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-xs text-muted">권장 조치</p>
          <p className="text-lg font-semibold text-ink">{segment.action}</p>
          <p className="text-sm text-muted">약한 항목: {c.weakPoints ?? weak}</p>
        </div>
        <div className="flex flex-col gap-1 sm:text-right">
          {traded ? (
            <>
              <p className="text-xs text-muted">거래금액 (가상)</p>
              <p className="num text-2xl font-bold text-ink">{formatAmount(c.trade.amount)}</p>
              <p className="text-xs text-muted">
                {c.trade.rank ? `거래 ${c.trade.rank}위 · ` : ""}비중 {formatPct(c.trade.share)}
              </p>
            </>
          ) : (
            <>
              <span className="w-fit rounded-lg bg-surface-2 px-2 py-1 text-xs text-muted sm:ml-auto">
                공략대상
              </span>
              <p className="text-xs text-muted">현재 거래 없음 · 잉여현금흐름</p>
              <p className="num text-2xl font-bold text-ink">{formatEok(c.latest.freeCashFlow)}</p>
            </>
          )}
        </div>
      </section>

      {/* 3. 네 항목 판정 */}
      <Section title="네 항목 판정" desc="양호 2점 · 주의 1점 · 위험 0점 — 위험 1개면 최대 4그룹, 2개 이상이면 5그룹">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {AREAS.map((a) => {
            const v = c.verdicts[a.key];
            const color = v ? VERDICT_COLOR[v] : "var(--muted)";
            return (
              <div
                key={a.key}
                className="flex flex-col gap-2 rounded-2xl border bg-surface p-4"
                style={{ borderColor: v && v !== "양호" ? `${color}88` : "var(--line)" }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink">{a.label}</span>
                  <VerdictTag v={v} />
                </div>
                <p className="text-sm text-muted">{areaDetail[a.key]}</p>
              </div>
            );
          })}
        </div>
      </Section>

      {/* 4. 핵심 지표 */}
      <Section
        title={`핵심 지표 (${c.latestYear ?? "최근"}년)`}
        desc={`매출 ${formatEok(c.latest.revenue)} · 영업이익 ${formatEok(c.latest.operatingIncome)} · 당기순이익 ${formatEok(c.latest.netIncome)} · 자산 ${formatEok(c.latest.totalAssets)} · 자본 ${formatEok(c.latest.totalEquity)}`}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {indicators(c).map((m) => {
            const color = m.level ? VERDICT_COLOR[m.level] : undefined;
            return (
              <div
                key={m.label}
                className="rounded-2xl border bg-surface px-4 py-3"
                style={{ borderColor: color ? `${color}88` : "var(--line)" }}
                title={m.hint}
              >
                <p className="flex items-center justify-between text-xs text-muted">
                  {m.label}
                  {m.level && <VerdictTag v={m.level} />}
                </p>
                <p className="num mt-1 text-2xl font-bold" style={{ color: m.level === "위험" ? "var(--bad)" : "var(--ink)" }}>
                  {m.value}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">{m.hint}</p>
              </div>
            );
          })}
        </div>
      </Section>

      {/* 5. 5년 재무 추이 */}
      <Section title="5년 재무 추이" desc={`사업보고서 주요계정 · ${c.basis ?? ""} 기준`}>
        <div className="grid gap-4 lg:grid-cols-2">
          <BarChart
            title="매출액"
            years={years}
            bars={[{ label: "매출액", color: "#a3e635", values: c.financials.map((f) => eok(f.revenue)) }]}
            format={formatEok}
            showValues
            emphasizeLatest
            note="자료: 사업보고서 매출액 · 최근 해만 진하게"
          />
          <BarChart
            title="영업이익 · 당기순이익"
            years={years}
            bars={[
              { label: "영업이익", color: "#a3e635", values: c.financials.map((f) => eok(f.operatingIncome)) },
              { label: "당기순이익", color: "#9aa39e", values: c.financials.map((f) => eok(f.netIncome)) },
            ]}
            format={formatEok}
          />
        </div>
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="px-3 py-2 text-left font-medium">항목</th>
                {years.map((y) => (
                  <th key={y} className={cell}>
                    {y}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["매출액", (f) => formatMillion(f.revenue)],
                  ["영업이익", (f) => formatMillion(f.operatingIncome)],
                  ["당기순이익", (f) => formatMillion(f.netIncome)],
                  ["자산총계", (f) => formatMillion(f.totalAssets)],
                  ["부채총계", (f) => formatMillion(f.totalLiabilities)],
                  ["자본총계", (f) => formatMillion(f.totalEquity)],
                  ["매출 성장률", (f) => formatPct(f.revenueGrowth)],
                  ["영업이익률", (f) => formatPct(f.operatingMargin)],
                  ["부채비율", (f) => formatPct(f.debtRatio, 0)],
                  ["유동비율", (f) => formatPct(f.currentRatio, 0)],
                  ["ROE", (f) => formatPct(f.roe)],
                ] as [string, (f: Company["financials"][number]) => string][]
              ).map(([label, get]) => (
                <tr key={label} className="border-b border-line last:border-0">
                  <td className="px-3 py-2 text-muted">{label}</td>
                  {c.financials.map((f) => (
                    <td key={f.year} className={`${cell} text-ink`}>
                      {get(f)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* 6. 5년 현금흐름 */}
      <Section title="5년 현금흐름" desc="영업 · 투자 · 재무 현금흐름의 부호로 현금흐름 유형을 읽습니다(참고용)">
        <BarChart
          title="현금흐름과 잉여현금흐름(FCF)"
          years={cashYears}
          bars={[
            { label: "영업활동", color: "#a3e635", values: c.cashFlows.map((f) => eok(f.operating)) },
            { label: "투자활동", color: "#4d7c0f", values: c.cashFlows.map((f) => eok(f.investing)) },
            { label: "재무활동", color: "#9aa39e", values: c.cashFlows.map((f) => eok(f.financing)) },
          ]}
          line={{ label: "FCF", color: "#fbbf24", values: c.cashFlows.map((f) => eok(f.freeCashFlow)) }}
          format={formatEok}
          width={1280}
          note="잉여현금흐름(FCF) = 영업활동현금흐름 − 유형자산 취득 · 자료: 사업보고서 현금흐름표"
        />
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="px-3 py-2 text-left font-medium">연도</th>
                <th className={`${cell} font-medium`}>영업</th>
                <th className={`${cell} font-medium`}>투자</th>
                <th className={`${cell} font-medium`}>재무</th>
                <th className={`${cell} font-medium`}>유형자산 취득</th>
                <th className={`${cell} font-medium`}>FCF</th>
                <th className={`${cell} font-medium`}>기말 현금</th>
                <th className="px-3 py-2 text-left font-medium">유형</th>
              </tr>
            </thead>
            <tbody>
              {c.cashFlows.map((f) => (
                <tr key={f.year} className="border-b border-line last:border-0">
                  <td className="px-3 py-2 text-muted">{f.year}</td>
                  {[f.operating, f.investing, f.financing, f.capex, f.freeCashFlow, f.endingCash].map((v, i) => (
                    <td key={i} className={`${cell} ${v != null && v < 0 ? "text-bad" : "text-ink"}`}>
                      {formatMillion(v)}
                    </td>
                  ))}
                  <td className="px-3 py-2">
                    <div className="flex min-w-64 items-center gap-2">
                      <VerdictTag v={f.verdict} />
                      <span className="text-xs text-muted">{f.type ?? "—"}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* 7. 리스크 신호 */}
      <Section title="리스크 신호" desc="판정 기준에 걸린 항목">
        {c.risks.length === 0 ? (
          <p className="rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-muted">
            기준에 걸린 신호 없음
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {c.risks.map((r, i) => {
              const v = (r.severity === "위험" || r.severity === "주의" ? r.severity : null) as Verdict | null;
              return (
                <li
                  key={i}
                  className="flex flex-wrap items-center gap-3 rounded-xl border bg-surface px-4 py-3 text-sm"
                  style={{ borderColor: v ? `${VERDICT_COLOR[v]}66` : "var(--line)" }}
                >
                  <VerdictTag v={v} />
                  <span className="text-muted">
                    {r.year} · {r.area}
                  </span>
                  <span className="text-ink">{r.message}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      {/* 8. 출처 */}
      <footer className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 text-xs leading-relaxed text-muted">
        <div className="flex flex-wrap items-center gap-3">
          {c.dartUrl && (
            <a
              href={c.dartUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink hover:bg-surface-2"
            >
              DART 사업보고서 원문 ↗
            </a>
          )}
          <span>{clientData.source.generatedNote}</span>
        </div>
        <details>
          <summary className="cursor-pointer text-ink">판정 기준 · 계산 방법</summary>
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
            {clientData.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
            <li>
              진단 5그룹 —{" "}
              {Object.values(SEGMENTS)
                .map((s) => `${s.id} ${s.name}: ${s.criteria}`)
                .join(" · ")}
            </li>
          </ul>
        </details>
      </footer>
    </main>
  );
}
