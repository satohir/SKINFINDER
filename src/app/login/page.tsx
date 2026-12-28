import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { Notice, PageHeading } from "@/components/skinlog/ui";
import { safeNext } from "@/lib/auth";
import { firstParam } from "@/lib/format";
import { AuthForms } from "./AuthForms";

export const metadata: Metadata = { title: "ログイン・新規登録" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-8 px-6 pt-10 pb-24 sm:px-8">
      <PageHeading
        eyebrow="MY SKIN LOG"
        title="肌ログにログイン"
        lead="記録はあなただけが見られます。はじめての方は「新規登録」からどうぞ。"
      />
      <div className="rounded-lg border border-line bg-surface p-6">
        <Suspense fallback={<Loading />}>
          <LoginBody searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginBody({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const next = safeNext(firstParam(sp.next));
  return (
    <div className="flex flex-col gap-5">
      {sp.account_deleted ? <Notice>アカウントと、すべての記録を削除しました。ご利用ありがとうございました。</Notice> : null}
      {sp.signed_out ? <Notice>ログアウトしました。</Notice> : null}
      {sp.confirm_error ? (
        <p role="alert" className="text-[15px] text-terracotta-dark">
          確認リンクが古いか、すでに使われています。もう一度ログインするか、登録をやり直してください。
        </p>
      ) : null}
      <AuthForms next={next} initialMode={firstParam(sp.mode) === "signup" ? "signup" : "signin"} />
    </div>
  );
}
