# Hackathon Guro

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Prisma 7 (SQLite) 기반 해커톤 스타터.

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
| `npm run db:migrate` | 스키마 변경 → 마이그레이션 생성/적용 (`prisma migrate dev`) |
| `npm run db:push` | 마이그레이션 없이 스키마를 DB에 바로 반영 (빠른 프로토타이핑용) |
| `npm run db:generate` | Prisma Client 재생성 |
| `npm run db:seed` | `prisma/seed.ts` 실행 |
| `npm run db:studio` | Prisma Studio (DB GUI) |
| `npm run db:reset` | DB 초기화 후 마이그레이션 재적용 |

## 구조

```
prisma/
  schema.prisma        # 데이터 모델 (User, Post 예시)
  migrations/          # 마이그레이션 이력
  seed.ts              # 시드 스크립트
prisma.config.ts       # Prisma 설정 (DB URL, 시드 명령)
src/
  app/
    page.tsx           # 메인 페이지 (정적)
  lib/prisma.ts        # PrismaClient 싱글톤
  generated/prisma/    # 자동 생성된 Prisma Client (git 제외)
```

## 참고

- **Prisma Client 사용**: `import { prisma } from "@/lib/prisma"`
- **Cache Components 활성화됨** (`next.config.ts`): 페이지에서 `export const dynamic = ...`를 쓸 수 없습니다.
  요청마다 DB를 조회하려면 해당 컴포넌트에서 `await connection()` (from `next/server`)을 호출하고 `<Suspense>`로 감싸세요.
- **Postgres로 바꾸려면**: `schema.prisma`의 `provider`를 `postgresql`로 바꾸고, `@prisma/adapter-pg`를 설치해 `src/lib/prisma.ts`의 어댑터를 교체한 뒤 기존 `prisma/migrations`를 지우고 다시 마이그레이션하세요.
- **배포(Vercel)**: 현재 앱 코드는 DB를 사용하지 않습니다. SQLite 파일은 Vercel에 배포되지 않으므로, DB 기능을 붙일 때는 호스팅 DB(Postgres 등)로 전환하고 Vercel 환경변수에 `DATABASE_URL`을 설정하세요.
