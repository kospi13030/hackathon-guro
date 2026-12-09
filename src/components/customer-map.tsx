"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { SEGMENTS, VERDICT_COLOR, type MapCompany, type SegmentId } from "@/lib/clients";
import { formatAmount, formatEok, formatPct } from "@/lib/format";

const CARD_H = 84;
const GAP = 10;
const VISIBLE = 7;
const STEP = CARD_H + GAP;
const LIST_H = VISIBLE * CARD_H + (VISIBLE - 1) * GAP;
const HEADER_H = 52; // 칸 머리글 높이 — 가운데 연결선이 카드와 같은 높이에서 시작하도록

type Side = "traded" | "prospect";
type Hover = { company: MapCompany; side: Side; x: number; y: number } | null;

// ---------- 휠 · 터치로 한 칸씩 넘기기 ----------

function usePager(count: number) {
  const [start, setStart] = useState(0);
  const startRef = useRef(0);
  const viewportRef = useRef<HTMLDivElement>(null);
  const maxStart = Math.max(0, count - VISIBLE);

  const go = useCallback(
    (next: number) => {
      const v = Math.min(maxStart, Math.max(0, next));
      startRef.current = v;
      setStart(v);
    },
    [maxStart],
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    let acc = 0;
    let lock = 0;
    let touchY: number | null = null;

    const canMove = (dir: number) => (dir > 0 ? startRef.current < maxStart : startRef.current > 0);

    const onWheel = (e: WheelEvent) => {
      const dir = Math.sign(e.deltaY);
      if (!dir || !canMove(dir)) return; // 끝에 닿으면 페이지가 스크롤되도록 둔다
      e.preventDefault();
      acc += e.deltaY;
      const now = performance.now();
      if (Math.abs(acc) >= 40 && now - lock > 110) {
        go(startRef.current + dir);
        acc = 0;
        lock = now;
      }
    };
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchY == null) return;
      const dy = touchY - e.touches[0].clientY; // 위로 밀면 양수 → 다음 기업
      const dir = Math.sign(dy);
      if (!dir || !canMove(dir)) return;
      e.preventDefault();
      if (Math.abs(dy) >= 36) {
        go(startRef.current + dir);
        touchY = e.touches[0].clientY;
      }
    };
    const onTouchEnd = () => {
      touchY = null;
    };
    // 포커스가 가려진 카드로 가도 브라우저가 내부 스크롤을 움직이지 않게
    const onScroll = () => {
      el.scrollTop = 0;
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("scroll", onScroll);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("scroll", onScroll);
    };
  }, [go, maxStart]);

  /** 키보드로 포커스가 간 카드가 보이도록 */
  const ensureVisible = (i: number) => {
    if (i < startRef.current) go(i);
    else if (i >= startRef.current + VISIBLE) go(i - VISIBLE + 1);
  };

  return { start, viewportRef, ensureVisible, maxStart };
}

// ---------- 카드 ----------

function SegmentBadge({ id }: { id: SegmentId }) {
  const s = SEGMENTS[id];
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold"
      style={{ color: s.color, background: `${s.color}26` }}
    >
      <span className="size-1.5 rounded-full" style={{ background: s.color }} />
      {s.id} {s.name}
    </span>
  );
}

interface CardProps {
  company: MapCompany;
  index: number;
  side: Side;
  barRatio: number;
  onHover: (h: Hover) => void;
  onFocus: () => void;
  /** 물레방아 안: 바깥 여백 없음 · 숨은 칸은 초점 제외 */
  inWheel?: boolean;
  hidden?: boolean;
}

function CompanyCard({ company: c, index, side, barRatio, onHover, onFocus, inWheel, hidden }: CardProps) {
  const color = SEGMENTS[c.segment].color;
  const traded = side === "traded";
  return (
    <Link
      href={`/company/${c.corpCode}`}
      aria-label={`${c.name} 경영진단 열기`}
      onMouseMove={(e) => onHover({ company: c, side, x: e.clientX, y: e.clientY })}
      onMouseLeave={() => onHover(null)}
      onFocus={onFocus}
      tabIndex={hidden ? -1 : undefined}
      aria-hidden={hidden || undefined}
      className="group relative flex shrink-0 flex-col justify-between overflow-hidden rounded-2xl border border-line bg-surface px-3.5 py-2.5 transition-colors duration-200 animate-rise hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      style={{
        height: CARD_H,
        marginBottom: inWheel ? 0 : GAP,
        animationDelay: `${(inWheel ? 0 : Math.min(index, VISIBLE)) * 70}ms`,
        [traded ? "borderLeft" : "borderRight"]: `3px solid ${color}`,
      }}
    >
      <div className={`flex items-center gap-2 ${traded ? "" : "flex-row-reverse"}`}>
        {traded ? (
          <span className="num w-5 text-center text-xs text-muted">{index + 1}</span>
        ) : inWheel ? null : (
          <span className="shrink-0 whitespace-nowrap rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] text-muted">공략대상</span>
        )}
        <SegmentBadge id={c.segment} />
        <span
          className={`min-w-0 truncate font-semibold text-ink ${traded ? "" : "text-right"}`}
          title={c.name}
        >
          {c.shortName}
        </span>
        <span className={`${traded ? "ml-auto" : "mr-auto"} num shrink-0 text-sm font-bold text-ink`}>
          {traded ? formatAmount(c.amount) : formatEok(c.freeCashFlow)}
        </span>
      </div>

      <div className={`flex items-center gap-1.5 text-[11.5px] text-muted ${traded ? "" : "justify-end"}`}>
        {traded ? (
          <>
            <span>매출 {formatEok(c.revenue)}</span>
            <span className="opacity-50">·</span>
            <span>영업이익률 {formatPct(c.operatingMargin)}</span>
          </>
        ) : (
          <>
            <span>영업현금 {formatEok(c.operatingCashFlow)}</span>
            <span className="opacity-50">·</span>
            <span style={{ color: c.cashFlowVerdict ? VERDICT_COLOR[c.cashFlowVerdict] : undefined }}>
              현금흐름 {c.cashFlowVerdict ?? "—"}
            </span>
          </>
        )}
        <span
          className={`${traded ? "ml-auto" : "mr-auto order-first"} text-[10.5px] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100`}
        >
          경영진단 →
        </span>
      </div>

      <div className="h-1 w-full overflow-hidden rounded-full bg-surface-2">
        <div
          className={`h-full rounded-full animate-grow ${traded ? "origin-left" : "ml-auto origin-right"}`}
          style={{
            width: `${Math.max(0, Math.min(1, barRatio)) * 100}%`,
            background: `linear-gradient(90deg, ${color}66, ${color})`,
            animationDelay: `${200 + Math.min(index, VISIBLE) * 70}ms`,
          }}
        />
      </div>
    </Link>
  );
}

// ---------- 좌우 칸 ----------

interface PanelProps {
  side: Side;
  title: string;
  subtitle: string;
  companies: MapCompany[];
  pager: ReturnType<typeof usePager>;
  onHover: (h: Hover) => void;
}

function Panel({ side, title, subtitle, companies, pager, onHover }: PanelProps) {
  const { start, viewportRef, ensureVisible } = pager;
  const n = companies.length;
  const end = Math.min(n, start + VISIBLE);
  const max =
    side === "traded"
      ? Math.max(...companies.map((c) => c.amount), 1)
      : Math.max(...companies.map((c) => c.freeCashFlow ?? 0), 1);
  const thumbH = n > VISIBLE ? (VISIBLE / n) * 100 : 100;
  const thumbTop = n > VISIBLE ? (start / n) * 100 : 0;
  const traded = side === "traded";

  return (
    <section aria-label={title} className="flex min-w-0 flex-col">
      <header
        className={`flex items-end gap-3 ${traded ? "" : "flex-row-reverse text-right"}`}
        style={{ height: HEADER_H - 8, marginBottom: 8 }}
      >
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          <p className="text-xs text-muted">{subtitle}</p>
        </div>
        <span className={`${traded ? "ml-auto" : "mr-auto"} num rounded-lg bg-surface-2 px-2 py-1 text-xs text-muted`}>
          {n === 0 ? "0" : `${start + 1}–${end}`} / {n}
        </span>
      </header>

      <div className={`flex gap-2 ${traded ? "" : "flex-row-reverse"}`}>
        <div
          ref={viewportRef}
          className="relative min-w-0 flex-1 overflow-hidden overscroll-contain"
          style={{ height: LIST_H }}
        >
          <div
            className="transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
            style={{ transform: `translateY(${-start * STEP}px)` }}
          >
            {companies.map((c, i) => (
              <CompanyCard
                key={c.corpCode}
                company={c}
                index={i}
                side={side}
                barRatio={(traded ? c.amount : (c.freeCashFlow ?? 0)) / max}
                onHover={onHover}
                onFocus={() => ensureVisible(i)}
              />
            ))}
          </div>
        </div>
        {/* 위치 막대 */}
        <div className="relative w-1 shrink-0 rounded-full bg-surface-2" style={{ height: LIST_H }} aria-hidden>
          <div
            className="absolute inset-x-0 rounded-full bg-accent transition-all duration-500"
            style={{ top: `${thumbTop}%`, height: `${thumbH}%` }}
          />
        </div>
      </div>
      {n > VISIBLE && (
        <p className={`mt-2 text-[11px] text-muted ${traded ? "" : "text-right"}`}>
          이 칸에서 휠을 굴리면(휴대폰은 위로 밀면) 다음 기업이 나옵니다
        </p>
      )}
    </section>
  );
}

// ---------- 물레방아(넓은 화면) ----------
// 가운데 오리온이엔씨가 바퀴 축, 양쪽 카드는 한 바퀴의 테두리(왼쪽 반원 = 거래 고객, 오른쪽 반원 = 공략대상).
// 휠 · 터치로 돌리면 카드가 원호를 따라 돌고, 끝에 닿으면 처음으로 이어진다. 가만히 두면 시계 방향으로 천천히 돈다.

const WHEEL_H = 800;
const WHEEL_CARD_W = 330;
const WHEEL_SPACING = CARD_H + 18; // 가운데에서 이웃 카드와의 세로 간격
const SHOWN = 3; // 가운데 기준 위아래로 보이는 칸 수(±3 → 7장)
const AUTO_MS = 3800;

/** i번째 카드가 바퀴 가운데(pos)에서 몇 칸 떨어졌는지 — 원형으로 이어 [-n/2, n/2) */
function offsetOf(i: number, pos: number, n: number) {
  let k = (((i - pos) % n) + n) % n;
  if (k >= n / 2) k -= n;
  return k;
}

function useWheelPos(n: number) {
  const [pos, setPos] = useState(0);
  const turn = useCallback((d: number) => setPos((p) => (((p + d) % n) + n) % n), [n]);
  return { pos, setPos, turn };
}

function WaterWheel({
  traded,
  prospects,
  totalAmount,
  onHover,
}: {
  traded: MapCompany[];
  prospects: MapCompany[];
  totalAmount: number;
  onHover: (h: Hover) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(1300);
  const left = useWheelPos(traded.length);
  const right = useWheelPos(prospects.length);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const hubX = W / 2;
  const hubY = WHEEL_H / 2;
  const R = Math.max(300, Math.min(hubX - WHEEL_CARD_W / 2 - 8, 520));
  const stepDeg = (2 * Math.asin(WHEEL_SPACING / (2 * R)) * 180) / Math.PI;

  // 휠 · 터치: 바퀴의 왼쪽 반 → 거래 고객, 오른쪽 반 → 공략대상
  const leftTurn = left.turn;
  const rightTurn = right.turn;
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let acc = 0;
    let lock = 0;
    let touch: { x: number; y: number } | null = null;
    const sideOf = (clientX: number) => (clientX - el.getBoundingClientRect().left < el.clientWidth / 2 ? leftTurn : rightTurn);

    const onWheel = (e: WheelEvent) => {
      const dir = Math.sign(e.deltaY);
      if (!dir) return;
      e.preventDefault();
      acc += e.deltaY;
      const now = performance.now();
      if (Math.abs(acc) >= 40 && now - lock > 120) {
        sideOf(e.clientX)(dir);
        acc = 0;
        lock = now;
      }
    };
    const onTouchStart = (e: TouchEvent) => {
      touch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!touch) return;
      const dy = touch.y - e.touches[0].clientY;
      if (Math.abs(dy) < 8) return;
      e.preventDefault();
      if (Math.abs(dy) >= 36) {
        sideOf(touch.x)(Math.sign(dy));
        touch = { x: touch.x, y: e.touches[0].clientY };
      }
    };
    const onTouchEnd = () => {
      touch = null;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, [leftTurn, rightTurn]);

  // 저절로 천천히 돈다(시계 방향: 왼쪽은 위로, 오른쪽은 아래로). 마우스 · 초점이 있으면 · 동작 줄이기면 멈춤
  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => {
      if (document.hidden) return;
      leftTurn(1);
      rightTurn(-1);
    }, AUTO_MS);
    return () => window.clearInterval(t);
  }, [paused, leftTurn, rightTurn]);

  /** side의 k칸째 각도(도). 왼쪽은 축에서 왼쪽(180°)을 기준으로, 아래로 갈수록 양수 */
  const items = (side: Side, list: MapCompany[], pos: number) => {
    const n = list.length;
    const max = side === "traded" ? Math.max(...list.map((c) => c.amount), 1) : Math.max(...list.map((c) => c.freeCashFlow ?? 0), 1);
    return list
      .map((c, i) => ({ c, i, k: offsetOf(i, pos, n), ratio: (side === "traded" ? c.amount : (c.freeCashFlow ?? 0)) / max }))
      .filter((x) => Math.abs(x.k) <= SHOWN + 1)
      .sort((a, b) => a.k - b.k);
  };

  const transformOf = (side: Side, k: number) => {
    const deg = k * stepDeg;
    const tilt = deg * 0.3; // 카드가 바퀴를 따라 살짝 기운다(물레방아 날개) — 글자가 읽히도록 작게
    const s = 1 - Math.min(Math.abs(k), SHOWN + 1) * 0.045;
    return side === "traded"
      ? `translate(${hubX}px, ${hubY}px) rotate(${-deg}deg) translateX(${-R}px) rotate(${deg - tilt}deg) translate(-50%, -50%) scale(${s})`
      : `translate(${hubX}px, ${hubY}px) rotate(${deg}deg) translateX(${R}px) rotate(${-deg + tilt}deg) translate(-50%, -50%) scale(${s})`;
  };

  const renderSide = (side: Side, list: MapCompany[], wheel: ReturnType<typeof useWheelPos>) =>
    items(side, list, wheel.pos).map(({ c, i, k, ratio }) => {
      const hidden = Math.abs(k) > SHOWN;
      return (
        <div
          key={c.corpCode}
          className="absolute left-0 top-0 transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
          style={{
            width: WHEEL_CARD_W,
            transform: transformOf(side, k),
            opacity: hidden ? 0 : 1 - Math.abs(k) * 0.16,
            zIndex: 20 - Math.abs(k),
            pointerEvents: hidden ? "none" : undefined,
          }}
        >
          <CompanyCard
            company={c}
            index={i}
            side={side}
            barRatio={ratio}
            onHover={onHover}
            onFocus={() => wheel.setPos(i)}
            inWheel
            hidden={hidden}
          />
        </div>
      );
    });

  // 바퀴살: 축 → 테두리 안쪽. 카드와 같은 각도로 돌도록 CSS 회전으로 그린다
  const spokes = (side: Side, list: MapCompany[], pos: number) =>
    items(side, list, pos).map(({ c, k }) => {
      const deg = side === "traded" ? 180 - k * stepDeg : k * stepDeg;
      const hidden = Math.abs(k) > SHOWN;
      const color = SEGMENTS[c.segment].color;
      const inner = 112;
      const outer = R - WHEEL_CARD_W / 2 - 6;
      return (
        <g
          key={c.corpCode}
          style={{
            transform: `rotate(${deg}deg)`,
            transformOrigin: `${hubX}px ${hubY}px`,
            transition: "transform 700ms cubic-bezier(0.2,0.8,0.2,1), opacity 700ms",
            opacity: hidden ? 0 : 1 - Math.abs(k) * 0.14,
            color,
          }}
        >
          <line x1={hubX + inner} y1={hubY} x2={hubX + outer} y2={hubY} stroke="currentColor" strokeOpacity={0.12} strokeWidth={7} />
          <line x1={hubX + inner} y1={hubY} x2={hubX + outer} y2={hubY} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.3} />
          <line
            x1={hubX + inner}
            y1={hubY}
            x2={hubX + outer}
            y2={hubY}
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeDasharray="8 112"
            className="animate-flow"
            style={{ animationDirection: side === "traded" ? "normal" : "reverse" }}
          />
          <circle cx={hubX + outer} cy={hubY} r={3} fill="currentColor" />
        </g>
      );
    });

  const label = (list: MapCompany[], pos: number) => `${pos + 1} / ${list.length}`;

  return (
    <div
      className="hidden lg:block"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="mb-2 grid grid-cols-2 items-end">
        <div>
          <h2 className="text-lg font-semibold text-ink">거래 고객</h2>
          <p className="text-xs text-muted">
            거래금액(가상) 큰 순 · 가운데 <span className="num text-ink">{label(traded, left.pos)}</span>
          </p>
        </div>
        <div className="text-right">
          <h2 className="text-lg font-semibold text-ink">공략대상 기업</h2>
          <p className="text-xs text-muted">
            거래 없는 기업 · 잉여현금흐름 큰 순 · 가운데 <span className="num text-ink">{label(prospects, right.pos)}</span>
          </p>
        </div>
      </div>

      <div ref={stageRef} className="relative overflow-hidden overscroll-contain" style={{ height: WHEEL_H }}>
        <svg className="absolute inset-0 h-full w-full" aria-hidden>
          {/* 바퀴 테 */}
          <circle cx={hubX} cy={hubY} r={R - WHEEL_CARD_W / 2 - 6} fill="none" stroke="var(--line)" strokeDasharray="3 6" />
          <circle cx={hubX} cy={hubY} r={R + WHEEL_CARD_W / 2 + 10} fill="none" stroke="var(--line)" strokeOpacity={0.6} />
          {spokes("traded", traded, left.pos)}
          {spokes("prospect", prospects, right.pos)}
        </svg>

        <div className="absolute grid place-items-center" style={{ left: hubX - 120, top: hubY - 120, width: 240, height: 240 }}>
          <CenterNode tradedCount={traded.length} totalAmount={totalAmount} />
        </div>

        {renderSide("traded", traded, left)}
        {renderSide("prospect", prospects, right)}
      </div>

      <p className="mt-2 text-center text-[11px] text-muted">
        바퀴의 왼쪽 · 오른쪽 위에서 휠을 굴리면(휴대폰은 밀면) 그쪽 바퀴가 돕니다 · 마우스를 올리면 멈춤 · 카드를 누르면 경영진단
      </p>
    </div>
  );
}

function CenterNode({ tradedCount, totalAmount }: { tradedCount: number; totalAmount: number }) {
  const dots = [1, 2, 3, 4, 5] as const;
  return (
    <div className="relative grid size-60 place-items-center">
      {/* 빛 */}
      <div className="absolute inset-4 rounded-full bg-accent/10 blur-2xl animate-pulse-glow" />
      {/* 천천히 도는 고리 + 5그룹 점 */}
      <div className="absolute inset-0 rounded-full border border-dashed border-accent/35 animate-spin-slow">
        {dots.map((id, i) => {
          const a = (i / dots.length) * Math.PI * 2 - Math.PI / 2;
          return (
            <span
              key={id}
              className="absolute size-2.5 rounded-full"
              style={{
                left: `calc(50% + ${Math.cos(a) * 50}% - 5px)`,
                top: `calc(50% + ${Math.sin(a) * 50}% - 5px)`,
                background: SEGMENTS[id].color,
                boxShadow: `0 0 12px ${SEGMENTS[id].color}`,
              }}
            />
          );
        })}
      </div>
      {/* 점 그물 */}
      <div
        className="relative grid size-48 place-items-center rounded-full border-2 border-accent/70 bg-surface"
        style={{
          backgroundImage: "radial-gradient(circle, var(--line) 1.2px, transparent 1.8px)",
          backgroundSize: "12px 12px",
          boxShadow: "0 0 32px rgb(163 230 53 / 0.25), inset 0 0 36px var(--bg)",
        }}
      >
        <div className="flex flex-col items-center gap-1 text-center">
          <span className="text-[10px] tracking-widest text-accent">ORION E&amp;C</span>
          <strong className="text-lg text-ink">(주)오리온이엔씨</strong>
          <span className="mt-1 text-xs text-muted">거래 {tradedCount}곳</span>
          <span className="num text-2xl font-bold text-ink">{formatAmount(totalAmount)}</span>
          <span className="text-[10px] text-muted">거래금액 · 가상</span>
        </div>
      </div>
    </div>
  );
}

// ---------- 툴팁 ----------

function Tooltip({ hover }: { hover: Hover }) {
  if (!hover) return null;
  const { company: c, side, x, y } = hover;
  const W = 280;
  const left = typeof window !== "undefined" && x + W + 24 > window.innerWidth ? x - W - 16 : x + 16;
  const rows: [string, string][] = [
    ["매출", formatEok(c.revenue)],
    ["영업이익률", formatPct(c.operatingMargin)],
    ["부채비율", formatPct(c.debtRatio, 0)],
    [side === "traded" ? "거래금액(가상)" : "잉여현금흐름", side === "traded" ? formatAmount(c.amount) : formatEok(c.freeCashFlow)],
  ];
  return (
    <div
      role="tooltip"
      className="pointer-events-none fixed z-50 rounded-2xl border border-line bg-surface p-3.5 text-sm"
      style={{ left, top: y + 16, width: W }}
    >
      <p className="font-semibold text-ink">{c.name}</p>
      <p className="mb-2 text-xs text-muted">{c.index}</p>
      <div className="mb-2 flex items-center gap-2">
        <SegmentBadge id={c.segment} />
        <span className="num text-xs text-muted">
          {c.score}/8점
        </span>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd className="num text-right text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 border-t border-line pt-2 text-xs">
        <span className="text-muted">약한 항목 </span>
        <span className="text-ink">{c.weak}</span>
      </p>
      <p className="mt-1 text-[11px] text-muted">누르면 경영진단 화면으로 이동</p>
    </div>
  );
}

// ---------- 전체 ----------

export function CustomerMap({
  traded,
  prospects,
  totalAmount,
}: {
  traded: MapCompany[];
  prospects: MapCompany[];
  totalAmount: number;
}) {
  const [hover, setHover] = useState<Hover>(null);
  const left = usePager(traded.length);
  const right = usePager(prospects.length);

  return (
    <>
      <WaterWheel traded={traded} prospects={prospects} totalAmount={totalAmount} onHover={setHover} />

      {/* 좁은 화면: 가운데 노드를 위에, 그 아래 세로 목록 */}
      <div className="mb-8 flex justify-center lg:hidden">
        <CenterNode tradedCount={traded.length} totalAmount={totalAmount} />
      </div>

      <div className="grid grid-cols-1 gap-10 lg:hidden">
        <Panel
          side="traded"
          title="거래 고객"
          subtitle="거래금액(가상) 큰 순"
          companies={traded}
          pager={left}
          onHover={setHover}
        />

        <Panel
          side="prospect"
          title="공략대상 기업"
          subtitle="거래 없는 기업 · 잉여현금흐름 큰 순"
          companies={prospects}
          pager={right}
          onHover={setHover}
        />
      </div>

      <Tooltip hover={hover} />
    </>
  );
}
