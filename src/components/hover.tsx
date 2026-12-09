"use client";

// 마우스를 올리면(키보드 초점도) 작은 창을 항목 바로 아래에 띄우고, 벗어나면 닫는다.
// 창은 body에 붙여(fixed) 표의 가로 스크롤 상자 등에 잘리지 않게 한다.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Pos = { top: number; left: number; width: number; above: boolean };

const GAP = 6;
const EST_H = 200; // 아래 공간이 이보다 좁으면 위로 띄운다

function usePopup<T extends HTMLElement>(popupWidth?: number) {
  const ref = useRef<T>(null);
  const [pos, setPos] = useState<Pos | null>(null);

  const show = () => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const width = Math.min(popupWidth ?? r.width, window.innerWidth - 16);
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
    const above = r.bottom + GAP + EST_H > window.innerHeight && r.top > EST_H + GAP;
    setPos({ top: above ? r.top - GAP : r.bottom + GAP, left, width, above });
  };
  const hide = () => setPos(null);

  // 스크롤 · 크기 바꾸기 중에는 위치가 어긋나므로 닫는다
  useEffect(() => {
    if (!pos) return;
    const close = () => setPos(null);
    window.addEventListener("scroll", close, { passive: true, capture: true });
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, { capture: true });
      window.removeEventListener("resize", close);
    };
  }, [pos]);

  const handlers = {
    onMouseEnter: show,
    onMouseLeave: hide,
    onFocus: show,
    onBlur: hide,
  };
  return { ref, pos, handlers };
}

function Popup({ pos, children }: { pos: Pos | null; children: ReactNode }) {
  if (!pos || typeof document === "undefined") return null;
  return createPortal(
    <div
      role="tooltip"
      className="pointer-events-none fixed z-50 rounded-2xl border border-line bg-surface p-3 shadow-[0_12px_32px_rgb(0_0_0/0.55)] animate-fade"
      style={{
        top: pos.top,
        left: pos.left,
        width: pos.width,
        transform: pos.above ? "translateY(-100%)" : undefined,
      }}
    >
      {children}
    </div>,
    document.body,
  );
}

/** 카드 등 블록 항목 — 작은 창 폭은 항목 폭(또는 popupWidth) */
export function HoverCard({
  popup,
  popupWidth,
  className,
  style,
  title,
  children,
}: {
  popup: ReactNode;
  popupWidth?: number;
  className?: string;
  style?: CSSProperties;
  title?: string;
  children: ReactNode;
}) {
  const { ref, pos, handlers } = usePopup<HTMLDivElement>(popupWidth);
  return (
    <div ref={ref} tabIndex={0} className={className} style={style} title={title} {...handlers}>
      {children}
      <Popup pos={pos}>{popup}</Popup>
    </div>
  );
}

/** 표의 행 — 행 왼쪽 아래에 작은 창 */
export function HoverRow({
  popup,
  popupWidth = 320,
  className,
  children,
}: {
  popup: ReactNode;
  popupWidth?: number;
  className?: string;
  children: ReactNode;
}) {
  const { ref, pos, handlers } = usePopup<HTMLTableRowElement>(popupWidth);
  return (
    <tr ref={ref} tabIndex={0} className={className} {...handlers}>
      {children}
      {/* 포털은 행 안에 DOM을 만들지 않는다 */}
      <Popup pos={pos}>{popup}</Popup>
    </tr>
  );
}

/** 마우스를 올린 동안만 다른 내용으로 바꿔 보여 준다(막대 → 꺾은선) */
export function HoverSwap({ normal, hover, className }: { normal: ReactNode; hover: ReactNode; className?: string }) {
  const [on, setOn] = useState(false);
  return (
    <div
      tabIndex={0}
      className={className}
      onMouseEnter={() => setOn(true)}
      onMouseLeave={() => setOn(false)}
      onFocus={() => setOn(true)}
      onBlur={() => setOn(false)}
    >
      {on ? hover : normal}
    </div>
  );
}
