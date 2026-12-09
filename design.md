# design.md — 오리온이엔씨 화면 디자인 기준

> **기준은 경영진단 대시보드**(`dart-dashboard`)이다. 고객 지도 · 엑셀 · 앞으로 만드는 화면은 모두 이 문서를 따른다.
> 값의 출처: `dart-dashboard/app/globals.css`(토큰 · 모션) · `components/Dashboard.tsx`(카드 · 배지 · 표) · `components/Charts.tsx`(그래프) · `app/layout.tsx`(틀). (2026-12-09)

---

## 1. 원칙

1. **어두운 바탕 + 라임 하나**: 강조색은 라임(`accent`) 하나만 쓴다. 나머지는 회색 단계와 판정색(양호 · 주의 · 위험)뿐이다.
2. **색은 토큰으로만**: 아래 표의 이름(`bg-surface`, `text-muted` …)으로 쓰고, 새 색을 즉석에서 만들지 않는다. 그래프처럼 hex가 필요한 곳은 표의 hex를 그대로 쓴다.
3. **색 = 뜻**: 초록 계열은 좋음, 노랑은 주의, 빨강은 위험이다. 장식으로 판정색을 쓰지 않는다.
4. **숫자가 주인공**: 큰 숫자 하나 + 작은 설명 한 줄. 숫자는 자리를 맞추고(`tabular-nums`) 한 줄로 쓴다.
5. **한국어 · 이모지 없음**: 줄바꿈은 낱말 단위(`word-break: keep-all`)로 한다. 판정은 원인을 단정하지 않는 '참고' 말투로 쓴다.

---

## 2. 색 토큰

| 토큰 | hex | 쓰는 곳 |
|---|---|---|
| `bg` | `#0a0c0b` | 페이지 바탕 |
| `surface` | `#131615` | 카드 바탕 |
| `surface-2` | `#1b1f1d` | 카드 안의 칸 · 아이콘 상자 · 행 hover · 그래프 트랙 · 보조 배지 |
| `line` | `#262b28` | 테두리 · 구분선 · 점선 눈금 |
| `ink` | `#f1f4f2` | 본문 · 제목 · 큰 숫자 |
| `muted` | `#9aa39e` | 설명 · 단위 · 축 글자 · 보조 계열(2번째 선) |
| `accent` | `#a3e635` | 강조 · 1번째 계열 · 현재 메뉴 · 링크 hover · 주 버튼 |
| `accent-deep` | `#4d7c0f` | 3번째 계열(진한 라임) |
| `on-accent` | `#0a0c0b` | 라임 바탕 위 글자 |
| `good` | `#a3e635` | 양호 |
| `caution` | `#fbbf24` | 주의 · 강조 선(잉여현금흐름) · 수기 입력 표시 |
| `bad` | `#f87171` | 위험 · 음수 금액 |

**보조 라임**(그래프 고리 · 단계용): `#65a30d`(중간) · `#d9f99d`(옅음)

**배지 바탕**: 판정색에 투명도 15%를 준다(`bg-good/15 text-good`). '확인 필요'는 `bg-surface-2 text-muted`.

### 2-1. 그래프 계열 순서
| 순서 | 색 | 예 |
|---|---|---|
| 1 | `#a3e635` accent | 매출액 · 영업이익률 · 영업활동 |
| 2 | `#9aa39e` muted | 영업이익 · 순이익률 · 재무활동 |
| 3 | `#4d7c0f` accent-deep | 투자활동 |
| 강조 선 | `#fbbf24` caution | 잉여현금흐름(FCF) |

### 2-2. 진단 5그룹 색(대시보드 팔레트로 통일)
판정색 3개(양호 · 주의 · 위험)를 5단계로 늘린다. 좋은 쪽은 라임, 보통은 회색, 나쁜 쪽은 노랑 · 빨강이다.

| 그룹 | hex | 근거 |
|---|---|---|
| 1 최우량 | `#a3e635` | accent = 양호 |
| 2 우량 | `#d9f99d` | 옅은 라임(양호에 가까움) |
| 3 보통 | `#9aa39e` | muted(중립) |
| 4 주의 | `#fbbf24` | caution |
| 5 위험 | `#f87171` | bad |

> 지금 고객 지도는 초록 · 파랑 · 노랑 · 주황 · 빨강(`lib/segments.mjs`)을 쓴다. 이 표로 바꾸면 대시보드와 같은 색이 된다(아래 8절).

---

## 3. 글자

- **글꼴**: `"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif`
- **숫자**: `.num` = `font-variant-numeric: tabular-nums; white-space: nowrap`. 금액 · % · 날짜에 모두 쓴다.

| 쓰임 | 크기 · 굵기 | Tailwind |
|---|---|---|
| 쪽 제목(회사 이름) | 24 → 30px · 700 | `text-2xl sm:text-3xl font-bold text-ink` |
| 카드 제목 | 16px · 600 | `font-semibold text-ink` |
| 큰 숫자(KPI) | 24px · 700 | `num text-2xl font-bold text-ink` |
| 본문 · 표 | 14px | `text-sm text-ink` |
| 설명 · 단위 · 출처 | 12px | `text-xs text-muted` |
| 작은 꼬리표 | 10px | `text-[10px] text-accent` + `bg-surface-2 rounded-md px-1.5 py-0.5` |

**금액 표기**: 억원 · 조원(`3.78조원`, `1,824억원`)을 쓴다. 그래프 눈금은 짧게(`334조`, `1,824억`) 쓴다. 음수는 `−`와 `text-bad`. 없는 값은 `—` 또는 '확인 필요'로 쓴다.

---

## 4. 틀(레이아웃)

- **최대 폭** 1440px, 바깥 여백 12 → 16px(`p-3 sm:p-4`), 칸 사이 16px(`gap-4`)
- **왼쪽 메뉴**(lg 이상): 폭 240px(`w-60`), `rounded-2xl border border-line bg-surface/60 p-4`, 화면에 붙어 있음(sticky). 아래에 최근 본 회사와 출처 문구를 둔다.
- **위쪽 막대**: 로고(라임 상승 화살표 + '경영진단') · 검색 상자(`rounded-xl border border-line bg-surface min-h-11`)
- **벤토 격자**: `grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12`. 카드마다 `xl:col-span-3 · 4 · 6 · 7 · 12`로 폭을 정한다.
- **반응형**: 390px에서 페이지 가로 스크롤이 없어야 한다. 넓은 표 · 그래프는 카드 안에서만 옆으로 밀린다(`overflow-x-auto` + 최소 폭).

---

## 5. 부품

**카드**
```html
<section class="min-w-0 rounded-2xl border border-line bg-surface p-5">
  <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
    <h2 class="flex items-center gap-2 font-semibold text-ink">
      <span class="grid size-7 place-items-center rounded-lg bg-surface-2 text-accent"><!-- 16px 선 아이콘 --></span>
      카드 제목
    </h2>
    <!-- 오른쪽: 꼬리표 · 토글 -->
  </div>
  …
</section>
```

| 부품 | 모양 |
|---|---|
| 판정 배지 | `rounded-full px-2.5 py-0.5 text-xs font-semibold` + 판정색/15 바탕 |
| 보조 꼬리표 | `rounded-lg bg-surface-2 px-2 py-1 text-xs text-muted` |
| 주 버튼 | `min-h-11 rounded-xl px-4 text-sm font-semibold bg-accent text-on-accent` |
| 보조 버튼 | `min-h-11 rounded-xl px-4 text-sm font-semibold border border-line text-accent` |
| 입력 | `rounded-xl border border-line bg-surface-2 p-3 text-ink focus:border-accent placeholder:text-muted` |
| 메뉴 항목 | `min-h-11 rounded-xl px-3 text-sm`, 현재 메뉴는 `bg-surface-2 font-semibold text-accent`, 나머지는 `text-muted hover:bg-surface-2 hover:text-ink` |
| 표 행 | `border-t border-line`, hover · 선택 시 `bg-surface-2`. 첫 열은 왼쪽 고정(`sticky left-0 bg-surface`) |
| 안내 · 오류 상자 | 노란 글자(`text-caution`)로 **원인 한 줄 + 해결 방법** |
| 아이콘 | 24 viewBox 선 아이콘, `stroke-width 2`, 둥근 끝, 16px(`size-4`) |

- 누를 수 있는 것은 높이 44px 이상(`min-h-11`)이어야 한다.
- 키보드 초점이 보여야 한다(`focus-visible:bg-surface-2` 또는 `focus:border-accent`).

---

## 6. 그래프

손으로 그린 SVG를 쓰고 그래프 패키지는 쓰지 않는다.

| 요소 | 규칙 |
|---|---|
| 트랙 · 빈 칸 | `surface-2` |
| 눈금선 | `line` 점선(`3 4`), 0선은 `muted` 0.8px 실선 |
| 축 글자 | `muted` 10 ~ 11px |
| 꺾은선 | 1번째 계열 2.5px, 나머지 1.8px. 점은 반지름 3.5px, `bg` 채움 + 계열색 테두리 |
| 면적 | 1번째 계열만 아래로 옅게 채움 |
| 막대 | 둥근 모서리. 강조 막대(최근)만 `accent`, 나머지는 옅게 |
| 게이지 · 고리 · 도넛 | 두께 9 ~ 16px, 둥근 끝, 색은 라임 단계(`#a3e635 · #65a30d · #d9f99d`) |
| 빛 | 강조 그래프에만 `.glow` = `drop-shadow(0 0 6px rgb(163 230 53 / .45))` |
| 마우스 | 올리면(휴대폰은 누르면) 그 기간이 강조되고 값이 나온다. 떠나면 원래대로 돌아간다 |
| 글 | 그래프 아래에 '자료 · 계산식' 한 줄(`text-xs text-muted`) |

---

## 7. 모션

| 이름 | 효과 | 시간 |
|---|---|---|
| `.bento > *` | 카드가 아래 14px에서 떠오르며 차례로(0.06초 간격) | 0.6s |
| `a-draw` | 고리 · 게이지가 0에서 그려짐 | 1.4s |
| `a-grow` | 막대가 아래에서 자람 | 1s |
| `a-line` | 꺾은선이 왼쪽부터 그려짐 | 1.5s |
| `a-pop` | 점이 톡 나타남 | 0.45s |
| `a-fade` · `a-rise` | 글자 · 칸이 나타남 | 0.5 ~ 0.6s |

- 곡선은 `cubic-bezier(0.2, 0.8, 0.2, 1)`이다. 늦춤은 `style="--d: 초"`로 준다.
- 전체가 약 2초 안에 끝나야 한다. `prefers-reduced-motion: reduce`이면 모든 모션을 끈다.

---

## 8. 다른 결과물에 적용하기

### 고객 지도(`scripts/build-map.mjs`) — 2026-12-09 적용 완료(왼쪽 '지금'은 적용 전)
| 항목 | 지금 | 통일안 |
|---|---|---|
| 바탕 | 남색 그라데이션(`#0d1f45 → #040a1a`) + 파란 격자 | `bg #0a0c0b`, 가운데만 옅은 라임 빛(`accent` 6 ~ 8%), 격자는 `line` |
| 카드 | 남색 그라데이션, 파란 그림자 | `surface` + `line` 테두리, `rounded 16`, 그림자 없음(선택 시 `.glow`) |
| 5그룹 색 | 초록 · 파랑 · 노랑 · 주황 · 빨강 | 2-2절 표(라임 · 옅은 라임 · 회색 · 노랑 · 빨강) |
| 글자색 | 하늘색 계열(`#93c5fd`, `#7dd3fc`) | `ink` · `muted` · `accent` |
| 제목 · 숫자 | 34px · 18px | 쪽 제목 30px · 카드 금액 `num` 굵게 |
| 가운데 노드 | 하늘 · 보라 빛 | 라임 빛 고리 + `surface` 원, 점은 5그룹 색 |
| '공략대상' 표시 | 흰 테두리 | 보조 꼬리표(`surface-2` + `muted`) |
| 모션 | 그대로 둔다(카드 떠오름 · 막대 자람 · 선 위 빛 흐름) | 곡선 · 시간만 7절 값으로 맞춤 |

### 엑셀(`lib/xlsx.mjs`)
| 항목 | 기준 |
|---|---|
| 머리글 | 진한 라임 바탕(`#4D7C0F` — 지금 값과 같음) + 흰 글자 |
| 판정 칸 | 양호 `#A3E635` · 주의 `#FBBF24` · 위험 `#F87171` 옅은 바탕(조건부 서식은 다음 단계) |
| 숫자 | `#,##0` · `0.0%`, 음수는 빨강 |
| 글꼴 | 맑은 고딕 10pt(엑셀 기본 환경) |

### 새 화면
- 1 ~ 7절을 그대로 따른다. 카드 · 배지 · 버튼은 5절 마크업을 복사해서 쓴다.
- 새 색이 꼭 필요하면 먼저 이 문서의 2절에 넣고 쓴다.
