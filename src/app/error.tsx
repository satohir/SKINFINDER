"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex max-w-site flex-col gap-4 px-6 py-24 sm:px-8">
      <h1 className="font-serif text-[28px] font-bold">データを読み込めませんでした</h1>
      <p className="text-muted">
        {process.env.NODE_ENV === "development" ? error.message : "時間をおいてもう一度お試しください。"}
      </p>
      <p>
        <button type="button" onClick={reset} className="cursor-pointer rounded-md bg-forest px-6 py-2.5 text-white">
          もう一度読み込む
        </button>
      </p>
    </main>
  );
}
