import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // env("DATABASE_URL")은 값이 없으면 예외를 던져, .env가 없는 CI/Vercel의
    // `prisma generate`(postinstall)가 실패함. generate는 DB 연결이 필요 없으므로 기본값 사용.
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  },
});
