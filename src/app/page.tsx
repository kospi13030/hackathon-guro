import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Hackathon Starter</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Next.js · TypeScript · Tailwind CSS · Prisma (SQLite)
        </p>
      </header>

      <Suspense fallback={<p className="text-zinc-500">불러오는 중…</p>}>
        <UserList />
      </Suspense>
    </main>
  );
}

async function UserList() {
  // cacheComponents 환경: 빌드 시 프리렌더링을 여기서 멈추고, 요청 시점에 DB를 조회
  await connection();
  const users = await prisma.user.findMany({
    include: { posts: { orderBy: { createdAt: "desc" } } },
    orderBy: { createdAt: "asc" },
  });

  if (users.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-zinc-300 p-6 text-zinc-500 dark:border-zinc-700">
        데이터가 없습니다. <code className="font-mono">npm run db:seed</code> 를 실행해 보세요.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {users.map((user) => (
        <li key={user.id} className="rounded-lg border border-zinc-200 p-5 dark:border-zinc-800">
          <p className="font-medium">
            {user.name ?? "(이름 없음)"}{" "}
            <span className="text-sm text-zinc-500">{user.email}</span>
          </p>
          <ul className="mt-3 flex flex-col gap-1 text-sm">
            {user.posts.map((post) => (
              <li key={post.id} className="flex items-center gap-2">
                <span
                  className={`rounded px-1.5 py-0.5 text-xs ${
                    post.published
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                      : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                  }`}
                >
                  {post.published ? "공개" : "초안"}
                </span>
                {post.title}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
