// 작은 창 안에 넣는 5년 꺾은선. 상태 없음 — 서버 · 클라이언트 어디서나 쓴다.
import { formatUnit, type Unit } from "@/lib/format";

export interface Trend {
  title: string;
  years: number[];
  values: (number | null)[];
  unit: Unit;
  /** 그래프 아래 한 줄 설명 */
  note?: string;
}

const W = 300;
const H = 128;
const PAD = { top: 22, right: 22, bottom: 22, left: 22 };

export function MiniLineChart({ title, years, values, unit, note }: Trend) {
  const nums = values.filter((v): v is number => v != null);
  const latest = [...values].reverse().find((v) => v != null) ?? null;

  if (nums.length === 0) {
    return (
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="text-xs text-muted">5년 값이 없습니다(원본 자료에 빈칸)</p>
      </div>
    );
  }

  // 추이가 잘 보이도록 값의 범위에 맞춘다(0선은 부호가 바뀔 때만)
  const lo = Math.min(...nums);
  const hi = Math.max(...nums);
  const pad = (hi - lo) * 0.15 || Math.abs(hi) * 0.1 || 1;
  const min = lo - pad;
  const max = hi + pad;
  const span = max - min;
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (years.length === 1 ? plotW / 2 : (i / (years.length - 1)) * plotW);
  const y = (v: number) => PAD.top + ((max - v) / span) * plotH;
  const pts = values.map((v, i) => (v == null ? null : ([x(i), y(v)] as const))).filter((p) => p != null);
  const d = pts.map(([px, py]) => `${px},${py}`).join(" ");
  const showZero = min < 0 && max > 0;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className={`num text-sm font-bold ${latest != null && latest < 0 ? "text-bad" : "text-accent"}`}>
          {formatUnit(latest, unit)}
        </p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${title} 5년 추이`}>
        {showZero && (
          <line x1={PAD.left} x2={W - PAD.right} y1={y(0)} y2={y(0)} stroke="var(--muted)" strokeWidth={0.8} />
        )}
        <line
          x1={PAD.left}
          x2={W - PAD.right}
          y1={H - PAD.bottom}
          y2={H - PAD.bottom}
          stroke="var(--line)"
          strokeDasharray="3 4"
        />
        <polyline
          points={d}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          className="animate-draw glow"
        />
        {values.map((v, i) =>
          v == null ? null : (
            <g key={years[i]} className="animate-fade">
              <circle cx={x(i)} cy={y(v)} r={3.5} fill="var(--bg)" stroke="var(--accent)" strokeWidth={2} />
              <text
                x={x(i)}
                y={y(v) - 8}
                textAnchor="middle"
                fontSize={9.5}
                fill={v < 0 ? "var(--bad)" : "var(--ink)"}
                className="num"
              >
                {formatUnit(v, unit, true)}
              </text>
            </g>
          ),
        )}
        {years.map((yr, i) => (
          <text key={yr} x={x(i)} y={H - 6} textAnchor="middle" fontSize={10} fill="var(--muted)">
            {yr}
          </text>
        ))}
      </svg>
      {note && <p className="text-[11px] text-muted">{note}</p>}
    </div>
  );
}
