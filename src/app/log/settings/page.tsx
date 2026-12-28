import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { LogNav } from "@/components/skinlog/LogNav";
import { BackLink, Card, PageHeading } from "@/components/skinlog/ui";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { CONSENT_VERSION } from "@/lib/skinlog/constants";
import { signOut } from "../actions";
import { DeleteAccountForm } from "./AccountForms";

export const metadata: Metadata = { title: "設定" };

export default function SettingsPage() {
  return (
    <>
      <LogNav current="/log/settings" />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 pt-10 pb-24 sm:px-8">
        <BackLink href="/log">マイページに戻る</BackLink>
        <PageHeading title="設定" />
        <Suspense fallback={<Loading />}>
          <Settings />
        </Suspense>
      </main>
    </>
  );
}

async function Settings() {
  const { supabase, user } = await requireUser("/log/settings");
  const { data: consents } = await supabase
    .from("user_consents")
    .select("consent_kind, version, agreed_at")
    .order("agreed_at", { ascending: false })
    .limit(1);
  const latest = consents?.[0] as { version: string; agreed_at: string } | undefined;

  return (
    <>
      <Card title="アカウント">
        <dl className="flex flex-col gap-2 text-[15px]">
          <div className="flex gap-2">
            <dt className="text-muted">メールアドレス</dt>
            <dd>{user.email ?? "—"}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-muted">記録の扱いへの同意</dt>
            <dd>
              {latest ? `${formatDate(latest.agreed_at)}（${latest.version === CONSENT_VERSION ? "最新の文面" : latest.version}）` : "まだ"}
            </dd>
          </div>
        </dl>
        <form action={signOut} className="mt-4">
          <button type="submit" className="min-h-11 cursor-pointer rounded-md border border-forest px-5 font-medium text-forest hover:bg-forest-soft">
            ログアウト
          </button>
        </form>
      </Card>

      <Card title="記録を書き出す">
        <p className="text-[15px] text-muted">あなたの記録をすべて JSON ファイルでダウンロードできます。</p>
        <p className="mt-3">
          <a href="/log/export" download>
            記録をダウンロードする（JSON）
          </a>
        </p>
      </Card>

      <Card title="アカウントを削除する">
        <DeleteAccountForm />
      </Card>
    </>
  );
}
