import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <p className="num text-5xl font-bold text-accent">404</p>
      <h1 className="text-xl font-semibold text-ink">기업을 찾을 수 없습니다</h1>
      <p className="text-sm text-muted">고객 명단에 없는 법인코드이거나 주소가 잘못되었습니다.</p>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-semibold text-accent hover:bg-surface-2"
      >
        ← 고객 지도로
      </Link>
    </main>
  );
}
