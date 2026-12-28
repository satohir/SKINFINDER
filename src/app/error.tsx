"use client";

import { EmptyDishIllustration } from "@/components/illustrations/SmallIllustrations";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex max-w-site flex-wrap items-center gap-x-14 gap-y-8 px-6 py-20 sm:px-8">
      <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-4">
        <h1 className="font-serif text-[28px] font-bold">データを読み込めませんでした</h1>
        <p className="text-muted">
          {process.env.NODE_ENV === "development" ? error.message : "時間をおいてもう一度お試しください。"}
        </p>
        <p>
          <button type="button" onClick={reset} className="cursor-pointer rounded-md bg-forest px-6 py-2.5 text-white">
            もう一度読み込む
          </button>
        </p>
      </div>
      <EmptyDishIllustration className="w-full max-w-[300px] flex-[1_1_220px]" />
    </main>
  );
}
