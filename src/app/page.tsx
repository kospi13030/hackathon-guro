export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Hackathon Starter</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Next.js · TypeScript · Tailwind CSS · Prisma
        </p>
      </header>

      <p className="rounded-lg border border-zinc-200 p-6 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        <code className="font-mono">src/app/page.tsx</code> 를 수정해서 시작하세요.
      </p>
    </main>
  );
}
