import { CustomerMap } from "@/components/customer-map";
import { SEGMENTS, clientData, getMapData, type SegmentId } from "@/lib/clients";

export default function Home() {
  const { traded, prospects, totalAmount } = getMapData();
  const ids = [1, 2, 3, 4, 5] as SegmentId[];
  const count = (list: { segment: SegmentId }[], id: SegmentId) => list.filter((c) => c.segment === id).length;

  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-5 py-10 sm:px-8">
      <header className="mb-10 text-center">
        <p className="text-xs tracking-[0.3em] text-accent">CUSTOMER MAP</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">오리온이엔씨 고객 지도</h1>
        <p className="mt-2 text-sm text-muted">
          코스피100 · 코스닥50 고객 {traded.length + prospects.length}곳 — 왼쪽은 거래 고객, 오른쪽은 공략대상. 기업을
          누르면 경영진단으로 이동합니다.
        </p>
      </header>

      <CustomerMap traded={traded} prospects={prospects} totalAmount={totalAmount} />

      <footer className="mt-12 rounded-2xl border border-line bg-surface px-5 py-4">
        <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
          {ids.map((id) => {
            const s = SEGMENTS[id];
            return (
              <li key={id} className="flex items-center gap-2" title={`${s.criteria} → ${s.action}`}>
                <span className="size-2.5 rounded-full" style={{ background: s.color }} />
                <span className="font-medium text-ink">
                  {id} {s.name}
                </span>
                <span className="text-muted">
                  거래 {count(traded, id)} · 공략 {count(prospects, id)}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
          진단 5그룹: 성장성 · 수익성 · 안정성 · 현금흐름을 양호 2 · 주의 1 · 위험 0점으로 더함(8점 만점, 위험 1개면 최대
          4그룹 · 2개 이상이면 5그룹). 거래금액은 실제 금액이 아닌 <strong className="text-ink">가상</strong> 배분입니다.
          <br />
          {clientData.source.generatedNote}
        </p>
      </footer>
    </main>
  );
}
