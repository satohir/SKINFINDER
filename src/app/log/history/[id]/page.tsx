import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { LogNav } from "@/components/skinlog/LogNav";
import { LegendLine, RadarChart } from "@/components/skinlog/RadarChart";
import { BackLink, Card, Notice, PrimaryLink } from "@/components/skinlog/ui";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import {
  ENDING_REASON_LABEL,
  REPURCHASE_LABEL,
  SELF_REPORT_NOTE,
  SKIN_ITEMS,
  SKIN_TYPE_LABEL,
  USAGE_FREQUENCY_LABEL,
  USAGE_STATUS_LABEL,
  USAGE_TIMING_LABEL,
  type EndingReason,
  type Repurchase,
  type SkinType,
  type UsageFrequency,
} from "@/lib/skinlog/constants";
import { formatDayShort, formatDaySlash, todayJst, weekNumber } from "@/lib/skinlog/dates";
import { isUuid } from "@/lib/skinlog/form";
import { getHistoryDetail, historyLabel, type SkinLog } from "@/lib/skinlog/queries";
import { DeleteHistoryForm } from "./DeleteHistoryForm";

export const metadata: Metadata = { title: "使用履歴" };

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const START_COLOR = "#A3532F";
const NOW_COLOR = "#1E3226";
const EXP_COLOR = "#5F7A35";

export default function HistoryPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <>
      <LogNav current="/log/histories" />
      <main className="mx-auto flex max-w-site flex-col gap-6 px-6 pt-10 pb-24 sm:px-8">
        <BackLink href="/log">マイページに戻る</BackLink>
        <Suspense fallback={<Loading />}>
          <HistoryDetail params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function HistoryDetail({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!isUuid(id)) notFound();
  const { supabase } = await requireUser(`/log/history/${id}`);
  const d = await getHistoryDetail(supabase, id);
  if (!d) notFound();

  const { history: h } = d;
  const label = historyLabel(h);
  const today = todayJst();
  const periodEnd = h.ended_at ?? today;
  const latestExp = d.experiences[0] ?? null;
  const expValues = d.axes.map((a) => latestExp?.scores.find((s) => s.axis_id === a.id)?.score ?? null);

  const compareName =
    d.compareLog &&
    (d.compareKind === "end"
      ? `使い終わったとき（${formatDayShort(d.compareLog.recorded_on)}）`
      : `${weekNumber(h.started_at, d.compareLog.recorded_on)}週目（${formatDayShort(d.compareLog.recorded_on)}）`);

  const diffs = d.startLog && d.compareLog ? biggestDiffs(d.startLog, d.compareLog) : [];
  const memos = collectMemos(d);

  return (
    <>
      {sp.created ? <Notice>使用商品を登録しました。毎日の肌の記録で「使ったもの」に選ぶと、この商品の記録として振り返れます。</Notice> : null}
      {sp.ended ? <Notice>振り返りを保存しました。</Notice> : null}
      {sp.experience ? <Notice>使用感を保存しました。</Notice> : null}

      <div>
        <p className="text-sm text-muted">
          使用履歴{label.category ? ` ・ ${label.category}` : ""}
          {label.brand ? ` ・ ${label.brand}` : ""}
          {h.custom ? " ・ 自分で登録した商品" : ""}
        </p>
        <h1 className="mt-1 font-serif text-[30px] font-bold">{label.name}</h1>
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
          <Meta label="使用期間">
            {formatDaySlash(h.started_at)} 〜 {h.ended_at ? formatDaySlash(h.ended_at) : "使用中"}（
            {h.status === "using" ? `${weekNumber(h.started_at, today)}週目` : USAGE_STATUS_LABEL[h.status]}）
          </Meta>
          {h.usage_timing ? <Meta label="タイミング">{USAGE_TIMING_LABEL[h.usage_timing]}</Meta> : null}
          {h.usage_frequency ? (
            <Meta label="頻度">
              {USAGE_FREQUENCY_LABEL[h.usage_frequency as UsageFrequency]}
              {h.usage_frequency_note ? `（${h.usage_frequency_note}）` : ""}
            </Meta>
          ) : null}
          {h.usage_amount ? <Meta label="使用量">{h.usage_amount}</Meta> : null}
          {h.overall_rating ? <Meta label="総合満足度">{h.overall_rating} / 5</Meta> : null}
          {h.purchased_at ? <Meta label="購入日">{formatDaySlash(h.purchased_at)}</Meta> : null}
          <Meta label="使った日の記録">{d.usedLogs.length}日</Meta>
        </dl>
        {h.usage_method ? <p className="mt-2 text-sm text-muted">使い方：{h.usage_method}</p> : null}
      </div>

      <div className="flex flex-wrap gap-6">
        <Card className="min-w-0 flex-[1_1_460px]" title="肌コンディション">
          <p className="-mt-2 text-[13px] text-muted">中心に近いほど「気にならない」。あなたの自己評価です。</p>
          {d.startLog || d.compareLog ? (
            <>
              <div className="mt-3 flex flex-wrap gap-4 text-[13px]">
                {d.startLog ? <LegendLine color={START_COLOR} dashed label={`使用開始時（${formatDayShort(d.startLog.recorded_on)}）`} /> : null}
                {d.compareLog && compareName ? <LegendLine color={NOW_COLOR} label={compareName} /> : null}
              </div>
              <div className="mt-2 flex justify-center">
                <RadarChart
                  title="肌コンディション（1＝気にならない、5＝とても気になる）"
                  axes={SKIN_ITEMS.map((i) => i.label)}
                  series={[
                    ...(d.startLog
                      ? [{ name: "使用開始時", values: SKIN_ITEMS.map((i) => d.startLog![i.key]), color: START_COLOR, dashed: true, fillOpacity: 0.12, strokeWidth: 2 }]
                      : []),
                    ...(d.compareLog && compareName
                      ? [{ name: compareName, values: SKIN_ITEMS.map((i) => d.compareLog![i.key]), color: NOW_COLOR, fillOpacity: 0.2 }]
                      : []),
                  ]}
                />
              </div>
              {diffs.length ? (
                <p className="mt-2 text-sm text-muted">
                  記録の差が大きかった項目：<strong className="text-ink">{diffs.join("、")}</strong>
                </p>
              ) : null}
              {!d.compareLog ? (
                <p className="mt-2 text-sm text-muted">
                  使い始めた翌日以降に肌を記録すると、使用開始時と比べられます。{" "}
                  <Link href="/log/record">今日の肌を記録する →</Link>
                </p>
              ) : null}
              {d.startLog?.skin_type ? (
                <p className="mt-1 text-[13px] text-muted">使用開始時の肌質（自己申告）：{SKIN_TYPE_LABEL[d.startLog.skin_type as SkinType]}</p>
              ) : null}
            </>
          ) : (
            <p className="mt-3 text-[15px] text-muted">
              使用開始時の肌が記録されていません。毎日の肌を記録すると、ここで変化を振り返れます。
            </p>
          )}
        </Card>

        <Card className="min-w-0 flex-[1_1_460px]" title="使用感">
          <p className="-mt-2 text-[13px] text-muted">外側ほど高評価（1〜5）。肌コンディションとは別の尺度です。</p>
          {latestExp ? (
            <>
              <div className="mt-3 flex flex-wrap gap-4 text-[13px]">
                <LegendLine color={EXP_COLOR} label={`${formatDate(latestExp.recorded_at)} の評価`} />
                {expValues.some((v) => v == null) ? <span className="text-muted">未評価の項目は0点として扱いません</span> : null}
              </div>
              <div className="mt-2 flex justify-center">
                <RadarChart
                  title="使用感（1〜5、高いほど高評価）"
                  axes={d.axes.map((a) => a.label)}
                  series={[{ name: "使用感", values: expValues, color: EXP_COLOR }]}
                />
              </div>
            </>
          ) : (
            <p className="mt-3 text-[15px] text-muted">まだ使用感を記録していません。</p>
          )}
          <p className="mt-3">
            <Link href={`/log/history/${h.id}/experience`}>{latestExp ? "使用感をもう一度記録する →" : "使用感を記録する →"}</Link>
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-6">
        <Card className="min-w-0 flex-[999_1_520px]" title="あなたのメモ">
          {memos.length === 0 ? (
            <p className="text-[15px] text-muted">
              この商品を「使ったもの」に選んだ日のメモや、使用感・振り返りのメモがここに並びます。
            </p>
          ) : (
            <ol className="flex flex-col gap-4">
              {memos.map((m) => (
                <li key={m.key} className="grid grid-cols-[64px_1fr] gap-3">
                  <span className="text-sm text-muted">{formatDayShort(m.date)}</span>
                  <span className="whitespace-pre-wrap">
                    {m.kind ? <span className="mr-2 text-xs text-muted">{m.kind}</span> : null}
                    {m.text}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          {h.product && h.product.status !== "published" ? (
            <Card>
              <p className="text-sm text-muted">この商品は、成分データベースでの公開を終了しました。あなたの記録はそのまま残っています。</p>
            </Card>
          ) : h.product ? (
            <Link
              href={`/products/${h.product.slug}`}
              className="flex flex-col gap-1 rounded-lg border border-line bg-surface p-6 text-ink no-underline hover:text-ink"
            >
              <span className="font-bold">この商品の全成分を見る</span>
              <span className="text-sm font-medium text-forest">成分データベースへ →</span>
            </Link>
          ) : h.custom?.ingredient_text ? (
            <Card title="全成分（あなたの入力）">
              <p className="text-sm whitespace-pre-wrap text-muted">{h.custom.ingredient_text}</p>
            </Card>
          ) : null}

          {h.status === "using" ? (
            <div className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-6">
              <span className="font-bold">使い終わったら</span>
              <span className="text-sm text-muted">
                使用開始時と同じ6項目で肌を振り返り、満足度と再購入するかを残しておけます。
              </span>
              <PrimaryLink href={`/log/history/${h.id}/end`}>使用を終了して振り返る</PrimaryLink>
            </div>
          ) : d.review ? (
            <Card title="振り返り">
              <dl className="flex flex-col gap-2 text-sm">
                {d.review.repurchase_intention ? (
                  <Meta label="再購入">{REPURCHASE_LABEL[d.review.repurchase_intention as Repurchase]}</Meta>
                ) : null}
                {d.review.ending_reason ? (
                  <Meta label="終了の理由">
                    {ENDING_REASON_LABEL[d.review.ending_reason as EndingReason]}
                    {d.review.ending_reason_note ? `（${d.review.ending_reason_note}）` : ""}
                  </Meta>
                ) : null}
              </dl>
            </Card>
          ) : null}
        </div>
      </div>

      <p className="text-[13px] text-muted">{SELF_REPORT_NOTE}</p>
      <p className="text-[13px] text-muted">記録期間：{formatDaySlash(h.started_at)} 〜 {formatDaySlash(periodEnd)}</p>

      <DeleteHistoryForm historyId={h.id} />
    </>
  );
}

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-1.5">
      <dt>{label}</dt>
      <dd className="font-bold text-ink">{children}</dd>
    </div>
  );
}

/** 使用開始時と比べて、差の大きかった項目（同じ大きさなら2つまで）。良し悪しの判定はしない */
function biggestDiffs(a: SkinLog, b: SkinLog): string[] {
  const rows = SKIN_ITEMS.flatMap((i) => {
    const x = a[i.key];
    const y = b[i.key];
    return x != null && y != null && x !== y ? [{ label: i.label, x, y, d: Math.abs(x - y) }] : [];
  });
  if (rows.length === 0) return [];
  const max = Math.max(...rows.map((r) => r.d));
  return rows
    .filter((r) => r.d === max)
    .slice(0, 2)
    .map((r) => `${r.label} ${r.x}→${r.y}`);
}

function collectMemos(d: NonNullable<Awaited<ReturnType<typeof getHistoryDetail>>>) {
  const out: { key: string; date: string; text: string; kind?: string }[] = [];
  const h = d.history;
  if (h.memo) out.push({ key: "start", date: h.started_at, text: h.memo, kind: "使い始め" });
  for (const l of d.usedLogs) if (l.memo) out.push({ key: `log-${l.id}`, date: l.recorded_on, text: l.memo });
  for (const e of d.experiences) {
    const text = [e.texture_note, e.change_note, e.memo].filter(Boolean).join("\n");
    if (text) out.push({ key: `exp-${e.id}`, date: todayJst(new Date(e.recorded_at)), text, kind: "使用感" });
  }
  if (d.review?.change_note && h.ended_at) out.push({ key: "review", date: h.ended_at, text: d.review.change_note, kind: "振り返り" });
  return out.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1));
}
