import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { PageHeading, inputClass } from "@/components/skinlog/ui";
import { safeNext } from "@/lib/auth";
import { firstParam } from "@/lib/format";

export const metadata: Metadata = {
  title: "合言葉を入力",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** 限定公開中の入口。SITE_PASSWORD が入っているとき、すべてのページがここへ送られる（src/proxy.ts） */
export default function GatePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-8 px-6 pt-10 pb-24 sm:px-8">
      <PageHeading
        eyebrow="PREVIEW"
        title="合言葉を入力してください"
        lead="SKIN FINDER は、いまは試してくださる方だけに公開しています。お知らせした合言葉を入れると、サイトが開きます。"
      />
      <div className="rounded-lg border border-line bg-surface p-6">
        <Suspense fallback={<Loading />}>
          <GateForm searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function GateForm({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const next = safeNext(firstParam(sp.next), "/");
  const error = Boolean(firstParam(sp.error));
  return (
    <form method="post" action="/api/gate" className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="gate-password" className="text-sm font-medium">
          合言葉
        </label>
        <input
          id="gate-password"
          name="password"
          type="password"
          autoComplete="off"
          autoCapitalize="off"
          required
          autoFocus
          aria-invalid={error || undefined}
          aria-describedby={error ? "gate-error" : undefined}
          className={inputClass}
        />
        {error ? (
          <p id="gate-error" role="alert" className="text-[15px] text-terracotta-dark">
            合言葉が違います。大文字・小文字や全角・半角も確かめてください。
          </p>
        ) : null}
      </div>
      <button type="submit" className="min-h-12 cursor-pointer rounded-md bg-forest px-8 py-3 font-bold text-white hover:bg-[#2b4535]">
        サイトを開く
      </button>
      <p className="text-[13px] text-muted">一度入ると、この端末とブラウザでは30日間は聞かれません。</p>
    </form>
  );
}
