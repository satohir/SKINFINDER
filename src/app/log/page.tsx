import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { PageTitle } from "@/components/PageTitle";
import { LogNav } from "@/components/skinlog/LogNav";
import { SkinBars } from "@/components/skinlog/SkinBars";
import { SkinCalendar } from "@/components/skinlog/SkinCalendar";
import { Card, Notice, PrimaryLink } from "@/components/skinlog/ui";
import { getCurrentUser } from "@/lib/auth";
import { firstParam } from "@/lib/format";
import {
  CONSENT_KINDS,
  CONSENT_VERSION,
  SKIN_ITEMS,
  SKIN_SCALE_NOTE,
  USAGE_STATUS_LABEL,
  USAGE_TIMING_LABEL,
} from "@/lib/skinlog/constants";
import { formatDayLong, formatDayShort, isIsoDate, isYearMonth, todayJst, weekNumber } from "@/lib/skinlog/dates";
import { getConsents, getMyPage, historyLabel, skinAverage, type HistoryRow } from "@/lib/skinlog/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "肌ログ" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function LogPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-site px-6 pt-10 sm:px-8">
          <Loading />
        </main>
      }
    >
      <LogHome searchParams={searchParams} />
    </Suspense>
  );
}

async function LogHome({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  if (!user) return <Landing />;

  const supabase = await createSupabaseServerClient();
  const agreed = await getConsents(supabase, CONSENT_VERSION);
  if (!CONSENT_KINDS.every((k) => agreed.includes(k))) redirect("/log/consent");

  const sp = await searchParams;
  const monthParam = firstParam(sp.month);
  const today = todayJst();
  const ym = isYearMonth(monthParam) && monthParam <= today.slice(0, 7) ? monthParam : today.slice(0, 7);
  const saved = firstParam(sp.saved);

  return (
    <>
      <LogNav current="/log" />
      <MyPage ym={ym} saved={isIsoDate(saved) ? saved : null} />
    </>
  );
}

// ---------- ログインしていないとき ----------

function Landing() {
  return (
    <main className="mx-auto flex max-w-site flex-col gap-8 px-6 pt-10 pb-24 sm:px-8">
      <PageTitle
        eyebrow="MY SKIN LOG"
        title="あなたの肌を、いちばん知っているのはあなた。"
        lead="使った化粧品と、その日の肌を1〜5で記録して、あとから振り返れます。"
        motif="log"
      />
      <ul className="grid max-w-3xl gap-3 border-t border-ink pt-6 text-[15px]">
        <li>・毎日の肌（乾燥・皮脂・毛穴・肌荒れ・赤み・ごわつき）を1〜5でタップして記録</li>
        <li>・使った商品ごとに、使い始めと今の肌・使用感をチャートで比べる</li>
        <li>・記録は初期設定で非公開。書き出し・削除ができ、退会するとすべて削除</li>
      </ul>
      <div className="flex flex-wrap items-center gap-4">
        <PrimaryLink href="/login?mode=signup">新規登録して肌ログをはじめる</PrimaryLink>
        <Link href="/login">ログイン</Link>
      </div>
      <p className="flex flex-wrap gap-6">
        <Link href="/products">商品をさがす →</Link>
        <Link href="/ingredients">成分を調べる →</Link>
      </p>
    </main>
  );
}

// ---------- マイページ ----------

async function MyPage({ ym, saved }: { ym: string; saved: string | null }) {
  const supabase = await createSupabaseServerClient();
  const d = await getMyPage(supabase, ym);

  const using = d.histories.filter((h) => h.status === "using");
  const finished = d.histories.filter((h) => h.status !== "using");
  const averages = new Map(d.monthLogs.map((l) => [l.recorded_on, skinAverage(l)]));
  const events = buildEvents(d.histories, d.recentLogs).slice(0, 6);

  return (
    <main className="mx-auto flex max-w-site flex-col gap-6 px-6 pt-10 pb-24 sm:px-8">
      {saved ? <Notice>{formatDayLong(saved)}の肌の記録を保存しました。</Notice> : null}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{formatDayLong(d.today)}</p>
          <h1 className="mt-1 font-serif text-[30px] font-bold">あなたの肌ログ</h1>
        </div>
        <dl className="flex flex-wrap gap-6 text-sm text-muted">
          <Stat label="使用中" value={using.length} />
          <Stat label="使用終了" value={finished.length} />
          <Stat label="記録した日" value={d.recordedDays} unit="日" />
        </dl>
      </div>

      <Link
        href="/log/record"
        className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-forest px-7 py-6 text-white no-underline hover:text-white"
      >
        <span className="flex flex-col">
          <span className="text-xl font-bold">
            {d.loggedToday ? "今日の肌は記録済みです" : "今日の肌は、まだ記録していません"}
          </span>
          <span className="text-sm text-on-forest-muted">
            {d.loggedToday ? "押すと、今日の記録を見直せます。" : "6項目をタップするだけ。30秒で終わります。"}
          </span>
        </span>
        <span className="rounded-md bg-white px-6 py-3 font-bold text-forest">
          {d.loggedToday ? "今日の記録を見る" : "今日の肌を記録する"}
        </span>
      </Link>

      <div className="flex flex-wrap gap-6">
        <Card
          className="min-w-0 flex-[1_1_340px]"
          title="最新の肌コンディション"
          aside={d.latest ? `${formatDayShort(d.latest.recorded_on)} の記録` : null}
        >
          {d.latest ? (
            <>
              <SkinBars log={d.latest} />
              <p className="mt-4 text-[13px] text-muted">{SKIN_SCALE_NOTE}（あなたの自己評価）</p>
            </>
          ) : (
            <p className="text-[15px] text-muted">まだ記録がありません。今日の肌から記録してみましょう。</p>
          )}
        </Card>
        <section className="min-w-0 flex-[999_1_520px] rounded-lg border border-line bg-surface p-6">
          <SkinCalendar ym={ym} today={d.today} averages={averages} />
        </section>
      </div>

      <Card
        title="使用中の商品"
        aside={
          <span className="flex gap-4">
            <Link href="/log/histories">すべての使用履歴</Link>
            <Link href="/log/products/new">＋ 商品を追加</Link>
          </span>
        }
      >
        {using.length === 0 ? (
          <p className="text-[15px] text-muted">
            使っている化粧品を登録すると、使い始めと今の肌を比べられます。{" "}
            <Link href="/log/products/new">商品を追加する →</Link>
          </p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
            {using.map((h) => (
              <li key={h.id}>
                <HistoryCard h={h} today={d.today} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="flex flex-wrap gap-6">
        <Card className="min-w-0 flex-[1_1_420px]" title="よく使っている成分">
          {d.frequent.length === 0 ? (
            <p className="text-[15px] text-muted">成分データベースの商品を登録すると、よく使っている成分がわかります。</p>
          ) : (
            <>
              <p className="-mt-2 text-[13px] text-muted">
                これまで登録した{d.frequent[0].total_products}商品（成分データベースの商品）のうち、配合されていた数
              </p>
              <ul className="mt-3 flex flex-col">
                {d.frequent.map((g) => (
                  <li key={g.ingredient_id}>
                    <Link
                      href={`/ingredients/${g.ingredient_id}`}
                      className="flex justify-between gap-3 border-b border-[#EEE9E1] py-3 text-ink no-underline"
                    >
                      <span>{g.display_name}</span>
                      <span className="text-muted">
                        {g.total_products}商品中 {g.product_count}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
        <Card className="min-w-0 flex-[1_1_420px]" title="最近のできごと">
          {events.length === 0 ? (
            <p className="text-[15px] text-muted">記録や商品の登録が、ここに新しい順に並びます。</p>
          ) : (
            <ol className="flex flex-col gap-4">
              {events.map((e) => (
                <li key={e.key} className="grid grid-cols-[56px_1fr] gap-3">
                  <span className="text-sm text-muted">{formatDayShort(e.date)}</span>
                  <span className="flex flex-col">
                    {e.href ? (
                      <Link href={e.href} className="font-medium text-ink">
                        {e.title}
                      </Link>
                    ) : (
                      <strong className="font-medium">{e.title}</strong>
                    )}
                    {e.sub ? <span className="text-sm text-muted">{e.sub}</span> : null}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </main>
  );
}

function Stat({ label, value, unit }: { label: string; value: number; unit?: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt>{label}</dt>
      <dd>
        <strong className="text-[22px] text-ink">{value}</strong>
        {unit ? ` ${unit}` : null}
      </dd>
    </div>
  );
}

function HistoryCard({ h, today }: { h: HistoryRow; today: string }) {
  const l = historyLabel(h);
  return (
    <Link
      href={`/log/history/${h.id}`}
      className="flex h-full flex-col gap-1 rounded-lg border-2 border-forest bg-paper p-5 text-ink no-underline hover:text-ink"
    >
      <span className="text-xs text-muted">{[l.category, l.brand].filter(Boolean).join(" ・ ") || "自分で登録した商品"}</span>
      <span className="font-bold">{l.name}</span>
      <span className="text-sm text-muted">
        {formatDayShort(h.started_at)}から {weekNumber(h.started_at, today)}週目
        {h.usage_timing ? ` ・ ${USAGE_TIMING_LABEL[h.usage_timing]}` : ""}
      </span>
      <span className="text-sm font-medium text-forest">記録と変化を見る →</span>
    </Link>
  );
}

interface EventItem {
  key: string;
  date: string;
  title: string;
  sub?: string;
  href?: string;
}

function buildEvents(histories: HistoryRow[], logs: Awaited<ReturnType<typeof getMyPage>>["recentLogs"]): EventItem[] {
  const out: EventItem[] = [];
  for (const log of logs) {
    const parts = SKIN_ITEMS.filter((i) => log[i.key] != null).map((i) => `${i.label}${log[i.key]}`);
    const sub = [
      parts.length > 3 ? `${parts.slice(0, 3).join("・")} ほか` : parts.join("・"),
      log.memo ? "メモあり" : "",
      log.usages.length ? `使ったもの ${log.usages.length}件` : "",
    ]
      .filter(Boolean)
      .join("　");
    out.push({ key: `log-${log.id}`, date: log.recorded_on, title: "肌の記録", sub, href: `/log/record?date=${log.recorded_on}` });
  }
  for (const h of histories) {
    const name = historyLabel(h).name;
    out.push({
      key: `start-${h.id}`,
      date: h.started_at,
      title: `${name}を使い始めました`,
      sub: h.usage_timing ? `使うタイミング：${USAGE_TIMING_LABEL[h.usage_timing]}` : undefined,
      href: `/log/history/${h.id}`,
    });
    if (h.ended_at && h.status !== "using") {
      out.push({
        key: `end-${h.id}`,
        date: h.ended_at,
        title: `${name}：${USAGE_STATUS_LABEL[h.status]}`,
        sub: h.overall_rating ? `満足度 ${h.overall_rating}` : undefined,
        href: `/log/history/${h.id}`,
      });
    }
  }
  return out.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1));
}
