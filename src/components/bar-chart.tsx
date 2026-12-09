// 연도별 묶음 막대(또는 꺾은선) + (선택) 강조 선. 상태 없는 컴포넌트라 서버 · 클라이언트 어디서나 쓴다. 추가 패키지 없음.

interface Series {
  label: string;
  color: string;
  values: (number | null)[];
}

interface Props {
  title: string;
  years: number[];
  bars: Series[];
  line?: Series;
  format: (v: number) => string;
  /** 막대 위에 값 표시(막대 계열이 하나일 때만) */
  showValues?: boolean;
  /** SVG 좌표 폭 — 넓은 자리에 놓을 때 키워서 글자가 커지지 않게 */
  width?: number;
  /** 막대 계열이 하나일 때 최근 해만 진하게(design.md 6절) */
  emphasizeLatest?: boolean;
  /** 그래프 아래 '자료 · 계산식' 한 줄 */
  note?: string;
  /** bar: 묶음 막대(기본) · line: 같은 값을 꺾은선으로 */
  mode?: "bar" | "line";
}

const DEFAULT_W = 640;
const H = 260;
const PAD = { top: 20, right: 12, bottom: 28, left: 78 };

function niceStep(range: number, ticks: number) {
  const raw = range / ticks;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}

export function BarChart({ title, years, bars, line, format, showValues, width: W = DEFAULT_W, emphasizeLatest, note, mode = "bar" }: Props) {
  const all = [...bars, ...(line ? [line] : [])].flatMap((s) => s.values).filter((v): v is number => v != null);
  const rawMin = Math.min(0, ...all);
  const rawMax = Math.max(0, ...all);
  const step = niceStep(rawMax - rawMin || 1, 4);
  const min = Math.floor(rawMin / step) * step;
  const max = Math.ceil(rawMax / step) * step || step;

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const y = (v: number) => PAD.top + ((max - v) / (max - min)) * plotH;
  const groupW = plotW / years.length;
  const barGap = 4;
  const barW = Math.min(36, (groupW * 0.7 - barGap * (bars.length - 1)) / bars.length);
  const groupX = (i: number) => PAD.left + groupW * i + groupW / 2;

  const ticks: number[] = [];
  for (let v = min; v <= max + step / 2; v += step) ticks.push(v);

  const linePts = line
    ? line.values
        .map((v, i) => (v == null ? null : `${groupX(i)},${y(v)}`))
        .filter(Boolean)
        .join(" ")
    : "";

  return (
    <figure className="min-w-0 rounded-2xl border border-line bg-surface p-5">
      <figcaption className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-semibold text-ink">{title}</span>
        <span className="flex flex-wrap gap-3 text-xs text-muted">
          {[...bars, ...(line ? [line] : [])].map((s) => (
            <span key={s.label} className="flex items-center gap-1.5">
              <span
                className={s === line || mode === "line" ? "h-0.5 w-3.5" : "size-2.5 rounded-sm"}
                style={{ background: s.color }}
              />
              {s.label}
            </span>
          ))}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title}>
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(t)}
              y2={y(t)}
              stroke={t === 0 ? "var(--muted)" : "var(--line)"}
              strokeWidth={t === 0 ? 0.8 : 1}
              strokeDasharray={t === 0 ? undefined : "3 4"}
            />
            <text x={PAD.left - 8} y={y(t)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="var(--muted)">
              {format(t)}
            </text>
          </g>
        ))}

        {years.map((yr, i) => {
          const totalW = bars.length * barW + (bars.length - 1) * barGap;
          return (
            <g key={yr}>
              {mode === "bar" && bars.map((s, k) => {
                const v = s.values[i];
                if (v == null) return null;
                const x = groupX(i) - totalW / 2 + k * (barW + barGap);
                const top = y(Math.max(0, v));
                const h = Math.max(1, Math.abs(y(v) - y(0)));
                return (
                  <g key={s.label}>
                    <rect x={x} y={top} width={barW} height={h} rx={3} fill={s.color} fillOpacity={emphasizeLatest && bars.length === 1 && i < years.length - 1 ? 0.45 : v < 0 ? 0.6 : 0.9}>
                      <title>{`${yr} ${s.label} ${format(v)}`}</title>
                    </rect>
                    {showValues && bars.length === 1 && (
                      <text
                        x={x + barW / 2}
                        y={v >= 0 ? top - 5 : top + h + 12}
                        textAnchor="middle"
                        fontSize={10.5}
                        fill="var(--ink)"
                      >
                        {format(v)}
                      </text>
                    )}
                  </g>
                );
              })}
              <text x={groupX(i)} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--muted)">
                {yr}
              </text>
            </g>
          );
        })}

        {mode === "line" &&
          bars.map((s, k) => {
            const pts = s.values.map((v, i) => (v == null ? null : ([groupX(i), y(v)] as const)));
            const valid = pts.filter((pt): pt is readonly [number, number] => pt != null);
            if (!valid.length) return null;
            const d = valid.map(([x, yy]) => `${x},${yy}`).join(" ");
            const area =
              k === 0 && valid.length > 1
                ? `M${valid[0][0]},${y(0)} L${d.replaceAll(" ", " L")} L${valid.at(-1)![0]},${y(0)} Z`
                : null;
            return (
              <g key={s.label}>
                {area && <path d={area} fill={s.color} fillOpacity={0.08} className="animate-fade" />}
                <polyline
                  points={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={k === 0 ? 2.5 : 1.8}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray={1}
                  className={`animate-draw ${k === 0 ? "glow" : ""}`}
                />
                {s.values.map((v, i) =>
                  v == null ? null : (
                    <g key={i} className="animate-fade">
                      <circle cx={groupX(i)} cy={y(v)} r={3.5} fill="var(--bg)" stroke={s.color} strokeWidth={2}>
                        <title>{`${years[i]} ${s.label} ${format(v)}`}</title>
                      </circle>
                      {showValues && bars.length === 1 && (
                        <text x={groupX(i)} y={y(v) - 10} textAnchor="middle" fontSize={10.5} fill="var(--ink)">
                          {format(v)}
                        </text>
                      )}
                    </g>
                  ),
                )}
              </g>
            );
          })}

        {line && (
          <g>
            <polyline points={linePts} fill="none" stroke={line.color} strokeWidth={2.5} strokeLinejoin="round" />
            {line.values.map((v, i) =>
              v == null ? null : (
                <circle key={i} cx={groupX(i)} cy={y(v)} r={3.5} fill="var(--bg)" stroke={line.color} strokeWidth={2}>
                  <title>{`${years[i]} ${line.label} ${format(v)}`}</title>
                </circle>
              ),
            )}
          </g>
        )}
      </svg>
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
    </figure>
  );
}
