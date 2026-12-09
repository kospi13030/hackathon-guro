# 오리온이엔씨 고객 지도 · 경영진단

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4. 기능 명세는 [spec.md](spec.md), 디자인 기준은 [design.md](design.md).

- `/` — 고객 지도(거래 고객 · 공략대상). 기업 카드를 누르면 경영진단으로 이동
- `/company/[법인코드]` — 기업 경영진단(5그룹 · 네 항목 판정 · 지표 · 5년 재무 · 현금흐름 · 리스크 신호)

## 데이터 갱신

```bash
# data1004/ 에 새 엑셀(오리온고객_경영진단_*.xlsx · 오리온이엔씨_거래기업_*.xlsx)을 넣고
npm run data:convert        # → src/data/clients.json (날짜가 가장 늦은 파일을 읽음)
```

앱은 DB 없이 `src/data/clients.json`만 읽고, 모든 기업 페이지를 빌드할 때 정적으로 만든다. 진단 5그룹은 판정값으로 다시 계산한다(엑셀 '거래기업_5그룹'과 같은 결과).

## 시작하기

```bash
npm install                 # 의존성 설치 + Prisma Client 생성(postinstall)
cp .env.example .env        # 환경변수 (DATABASE_URL)
npm run db:migrate          # 마이그레이션 적용 → dev.db 생성
npm run db:seed             # 샘플 데이터 (선택)
npm run dev                 # http://localhost:3000
```

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` / `start` | 프로덕션 빌드 / 실행 |
| `npm run lint` | ESLint |
| `npm run data:convert` | 엑셀 → `src/data/clients.json` |
| `npm run db:migrate` | 스키마 변경 → 마이그레이션 생성/적용 (`prisma migrate dev`) |
| `npm run db:push` | 마이그레이션 없이 스키마를 DB에 바로 반영 (빠른 프로토타이핑용) |
| `npm run db:generate` | Prisma Client 재생성 |
| `npm run db:seed` | `prisma/seed.ts` 실행 |
| `npm run db:studio` | Prisma Studio (DB GUI) |
| `npm run db:reset` | DB 초기화 후 마이그레이션 재적용 |

## 구조

```
data1004/                      # 원본 엑셀
scripts/convert-data.mjs       # 엑셀 → JSON (추가 패키지 없음)
src/
  data/clients.json            # 앱이 읽는 데이터 (커밋 대상)
  lib/clients.ts               # 타입 · 5그룹 계산 · 조회
  lib/format.ts                # 억원 · 조원 · % 표기
  components/customer-map.tsx  # 고객 지도(휠 · 터치 넘기기, 연결선, 툴팁)
  components/bar-chart.tsx     # SVG 막대 · 선 그래프
  app/page.tsx                 # /
  app/company/[corpCode]/      # /company/[법인코드]
prisma/ · prisma.config.ts     # (지금은 사용하지 않음)
```

## 참고

- **Prisma Client 사용**: `import { prisma } from "@/lib/prisma"`
- **Cache Components 활성화됨** (`next.config.ts`): 페이지에서 `export const dynamic = ...`를 쓸 수 없습니다.
  요청마다 DB를 조회하려면 해당 컴포넌트에서 `await connection()` (from `next/server`)을 호출하고 `<Suspense>`로 감싸세요.
- **Postgres로 바꾸려면**: `schema.prisma`의 `provider`를 `postgresql`로 바꾸고, `@prisma/adapter-pg`를 설치해 `src/lib/prisma.ts`의 어댑터를 교체한 뒤 기존 `prisma/migrations`를 지우고 다시 마이그레이션하세요.
- **배포(Vercel)**: 현재 앱 코드는 DB를 사용하지 않습니다. SQLite 파일은 Vercel에 배포되지 않으므로, DB 기능을 붙일 때는 호스팅 DB(Postgres 등)로 전환하고 Vercel 환경변수에 `DATABASE_URL`을 설정하세요.
