import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { VerificationBadge } from "@/components/VerificationBadge";
import { SOURCE_TYPE_LABEL, formatDate } from "@/lib/format";
import { getIngredientPage, listIngredientPaths } from "@/lib/queries";
import { SITE_NAME, absoluteUrl, ingredientPath } from "@/lib/site";
import type { IngredientLink, IngredientPageData } from "@/lib/types";

type Params = Promise<{ slug: string }>;

const ALIAS_KIND_LABEL: Record<string, string> = {
  former_name: "旧表示名称",
  inci_variant: "INCI名の表記違い",
  common: "通称",
  variant: "表記ゆれ",
  quasi_drug_name: "医薬部外品の表示名称",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Supabase の接続先がない状態で `next build` するときに使う、検証用のダミー（ページは 404 になる）
const PLACEHOLDER = "__placeholder__";

function decodeKey(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** 公開中の成分ページをビルド時に作っておく（それ以外も初回アクセス時に作られて保存される） */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()) {
    console.warn("[ingredients] Supabase の接続先がないため、成分ページはビルド時に作らず、アクセス時に作ります。");
    return [{ slug: PLACEHOLDER }];
  }
  const rows = await listIngredientPaths();
  return rows.length > 0 ? rows.map((r) => ({ slug: r.key })) : [{ slug: PLACEHOLDER }];
}

/** 検索結果に出る説明文（120字前後）。説明は配合目的・性質の範囲のデータから組み立てる */
function metaDescription(ing: IngredientPageData): string {
  const what =
    ing.category && ing.category !== "その他"
      ? `化粧品に${ing.category}として配合される成分です。`
      : "化粧品に配合される成分です。";
  const inci = ing.inci_name ? `（${ing.inci_name}）` : "";
  const count =
    ing.products.length > 0 ? `${SITE_NAME}に登録した${ing.products.length}商品の全成分表示にあります。` : "";
  // 説明の1文目は「〜の一種。」のように名詞で終わる書き方なので、「〇〇とは、」に続けて読める
  const text = `${ing.display_name}${inci}とは、${ing.description || what}${count}`;
  return text.length > 130 ? `${text.slice(0, 129)}…` : text;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const key = decodeKey((await params).slug);
  if (key === PLACEHOLDER) return { title: "成分が見つかりません", robots: { index: false } };
  const ing = await getIngredientPage(key);
  if (!ing) return { title: "成分が見つかりません", robots: { index: false } };
  const path = ingredientPath(ing);
  const title = `${ing.display_name}とは｜配合目的・性質と配合商品`;
  const description = metaDescription(ing);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "article", title: `${title}｜${SITE_NAME}`, description, url: path },
  };
}

// 成分ページは Suspense の外でデータを読む。ない成分は 404、旧 URL は 308 を、HTML を返す前に
// ステータスコードで返すため（検索エンジンが「中身のないページ」や転送を正しく扱えるように）。
// データは "use cache" なので、ビルド時に全ページが静的に作られ、新しい成分は初回アクセス時に作られる。
export default async function IngredientPage({ params }: { params: Params }) {
  const key = decodeKey((await params).slug);
  if (key === PLACEHOLDER) notFound();
  const ing = await getIngredientPage(key);
  if (!ing) notFound();
  // 旧 URL（/ingredients/<id>）は slug の URL に恒久的に転送する
  if (UUID.test(key) && ing.slug) permanentRedirect(ingredientPath(ing));
  return (
    <main className="mx-auto flex max-w-site flex-col gap-6 px-6 pt-10 pb-20 sm:px-8">
      <IngredientView ing={ing} />
    </main>
  );
}

function IngredientView({ ing }: { ing: IngredientPageData }) {
  const path = ingredientPath(ing);
  const name = encodeURIComponent(ing.display_name);
  const signupHref = `/login?mode=signup&next=${encodeURIComponent("/log")}`;

  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "トップ", item: absoluteUrl("/") },
              { "@type": "ListItem", position: 2, name: "成分辞典", item: absoluteUrl("/ingredients") },
              { "@type": "ListItem", position: 3, name: ing.display_name, item: absoluteUrl(path) },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "DefinedTerm",
            name: ing.display_name,
            alternateName: [ing.inci_name, ...ing.aliases.map((a) => a.alias_name)].filter(Boolean),
            description: ing.description ?? ing.function_description ?? undefined,
            url: absoluteUrl(path),
            inDefinedTermSet: {
              "@type": "DefinedTermSet",
              name: `${SITE_NAME} 成分辞典`,
              url: absoluteUrl("/ingredients"),
            },
          },
        ]}
      />

      <nav aria-label="パンくず" className="text-sm text-muted">
        <ol className="flex flex-wrap gap-x-1.5">
          <li>
            <Link href="/">トップ</Link> ／
          </li>
          <li>
            <Link href="/ingredients">成分辞典</Link> ／
          </li>
          <li aria-current="page">{ing.display_name}</li>
        </ol>
      </nav>

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          <div>
            <p className="text-sm text-muted">{ing.category ?? "分類 未登録"}</p>
            <h1 className="mt-1 font-serif text-[30px] font-bold leading-snug">{ing.display_name}</h1>
            <p className="mt-1 text-sm text-muted">INCI名：{ing.inci_name ?? "—"}</p>
          </div>

          <section aria-labelledby="about" className="rounded-lg border border-line bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="about" className="text-lg font-bold">
                {ing.display_name}とは
              </h2>
              <VerificationBadge status={ing.verification_status} />
            </div>
            <dl className="mt-3 flex flex-col gap-3 text-[15px] leading-relaxed">
              {ing.function_description ? (
                <div>
                  <dt className="text-[13px] text-muted">主な配合目的</dt>
                  <dd>{ing.function_description}</dd>
                </div>
              ) : null}
              {ing.description ? (
                <div>
                  <dt className="text-[13px] text-muted">説明</dt>
                  <dd>{ing.description}</dd>
                </div>
              ) : null}
              {ing.detail_description ? (
                <div>
                  <dt className="text-[13px] text-muted">くわしく</dt>
                  <dd className="whitespace-pre-line">{ing.detail_description}</dd>
                </div>
              ) : null}
            </dl>
            <p className="mt-4 text-[13px] text-muted">
              配合の目的や一般的な性質の説明で、効果・効能を保証するものではありません。肌に合うかどうかは人によって違います。
            </p>
          </section>

          {ing.products.length > 0 && ing.position ? <PositionSection ing={ing} /> : null}

          <section aria-labelledby="in-products" className="rounded-lg border border-line bg-surface p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="in-products" className="text-lg font-bold">
                この成分を配合する商品 {ing.products.length}件
              </h2>
              <p className="flex gap-4 text-sm">
                <Link href={`/products?with=${name}`}>含む商品で絞り込む</Link>
                <Link href={`/products?without=${name}`}>含まない商品を探す</Link>
              </p>
            </div>
            {ing.products.length === 0 ? (
              <p className="mt-3 text-muted">登録している商品にはありません。</p>
            ) : (
              <ul className="mt-3 grid gap-x-6 md:grid-cols-2">
                {ing.products.map((p) => (
                  <li key={p.slug} className="border-b border-line">
                    <Link
                      href={`/products/${p.slug}`}
                      className="flex flex-col py-3 text-ink no-underline hover:text-forest"
                    >
                      <span className="text-[13px] text-muted">
                        {p.category_name} ・ {p.brand_name}
                      </span>
                      <span>{p.name}</span>
                      <span className="text-[13px] text-muted">
                        全成分表示の{p.display_order}番目（全{p.ingredient_total}成分）
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-[13px] text-muted">
              登録している商品の全成分表示に、この成分の名称があるものを並べています。並び順は分類・ブランド名の順で、広告の有無とは関係ありません。
            </p>
          </section>

          <section
            aria-labelledby="skinlog-cta"
            className="flex flex-col gap-3 rounded-lg bg-forest px-6 py-7 text-on-forest sm:px-8"
          >
            <p className="text-xs tracking-[0.18em] text-terracotta">MY SKIN LOG</p>
            <h2 id="skinlog-cta" className="font-serif text-xl font-bold leading-snug">
              あなたの肌を、いちばん知っているのはあなた。
            </h2>
            <p className="text-[15px] leading-relaxed text-on-forest-muted">
              成分の名前を知ったら、次は自分の記録です。MY SKIN LOG
              では、使った化粧品とその日の肌の状態を記録できます。記録がたまると、あなたがよく使っている成分も一覧で見られます。記録は初期設定で本人にだけ表示されます。
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                href={signupHref}
                className="inline-block rounded-sm bg-terracotta px-6 py-3 text-sm font-bold text-forest no-underline hover:bg-[#ea9c78] hover:text-forest"
              >
                無料で記録をはじめる
              </Link>
              <Link
                href={`/login?next=${encodeURIComponent("/log")}`}
                className="text-sm text-on-forest hover:text-on-forest"
              >
                登録済みの方はログイン
              </Link>
            </p>
          </section>

          {ing.aliases.length > 0 ? (
            <section aria-labelledby="aliases" className="rounded-lg border border-line bg-surface p-6">
              <h2 id="aliases" className="text-lg font-bold">
                別名・ほかの表記
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2 text-sm">
                {ing.aliases.map((a) => (
                  <li key={a.alias_name} className="rounded-md border border-line-strong px-3 py-1.5">
                    {a.alias_name}
                    <span className="ml-2 text-xs text-muted">{ALIAS_KIND_LABEL[a.alias_kind] ?? a.alias_kind}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          {ing.co_occurring.length > 0 ? (
            <RelatedList
              id="co-occurring"
              title="一緒に配合されていることが多い成分"
              note="この成分を含む登録商品に、ほかによく入っている成分です。"
              items={ing.co_occurring.map((r) => ({ ...r, meta: `${r.shared}商品` }))}
            />
          ) : null}
          {ing.same_category.length > 0 ? (
            <RelatedList
              id="same-category"
              title={`同じ分類（${ing.category}）の成分`}
              items={ing.same_category.map((r) => ({ ...r, meta: `${r.product_count}商品に配合` }))}
            />
          ) : null}

          <section aria-labelledby="ing-source" className="rounded-lg border border-line bg-surface p-6 text-sm">
            <h2 id="ing-source" className="text-base font-bold">
              説明の出典
            </h2>
            {ing.sources.length === 0 ? (
              <p className="mt-2 text-muted">未登録</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-3">
                {ing.sources.map((s, k) => (
                  <li key={k}>
                    <span className="text-muted">{SOURCE_TYPE_LABEL[s.source_type]}</span>
                    <br />
                    {s.source_url ? (
                      <a href={s.source_url} target="_blank" rel="nofollow noopener noreferrer">
                        {s.title ?? s.source_url}
                      </a>
                    ) : (
                      (s.title ?? "—")
                    )}
                    <br />
                    <span className="text-muted">取得日 {formatDate(s.retrieved_at)}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-muted">確認日 {formatDate(ing.checked_at)}</p>
          </section>
        </aside>
      </div>
    </>
  );
}

/** 全成分表示のどのあたりに書かれているか（登録商品の事実だけ） */
function PositionSection({ ing }: { ing: IngredientPageData }) {
  const pos = ing.position ?? { front: 0, middle: 0, back: 0 };
  const total = pos.front + pos.middle + pos.back;
  const rows = [
    { label: "前のほう（先頭から3分の1まで）", n: pos.front },
    { label: "中ほど", n: pos.middle },
    { label: "後ろのほう（最後の3分の1）", n: pos.back },
  ];
  return (
    <section aria-labelledby="position" className="rounded-lg border border-line bg-surface p-6">
      <h2 id="position" className="text-lg font-bold">
        全成分表示のどこに書かれているか
      </h2>
      <p className="mt-2 text-[15px]">
        登録している{total}商品で、{ing.display_name}が全成分表示のどのあたりに書かれているかを数えました。
      </p>
      <ul className="mt-3 flex flex-col gap-2 text-sm">
        {rows.map((r) => (
          <li key={r.label} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="w-56 shrink-0 text-muted">{r.label}</span>
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <span
                aria-hidden
                className="h-2.5 rounded-sm bg-forest"
                style={{ width: `${total ? Math.max((r.n / total) * 100, r.n > 0 ? 2 : 0) : 0}%`, maxWidth: "70%" }}
              />
              <span className="shrink-0">{r.n}商品</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13px] text-muted">
        化粧品の全成分表示は、原則として配合量の多い順に書くことになっています。ただし1%以下の成分と着色剤は順不同でよく（平成13年
        厚生労働省通知「化粧品の全成分表示の表示方法等について」）、医薬部外品はこのルールの対象ではありません。配合目的ごとに並べて表示しているメーカーもあります。そのため、位置は配合量のおおよその目安にとどまります。
      </p>
    </section>
  );
}

function RelatedList({
  id,
  title,
  note,
  items,
}: {
  id: string;
  title: string;
  note?: string;
  items: (IngredientLink & { meta: string })[];
}) {
  return (
    <section aria-labelledby={id} className="rounded-lg border border-line bg-surface p-6 text-sm">
      <h2 id={id} className="text-base font-bold">
        {title}
      </h2>
      {note ? <p className="mt-1 text-[13px] text-muted">{note}</p> : null}
      <ul className="mt-2">
        {items.map((r) => (
          <li key={r.id} className="border-b border-line last:border-b-0">
            <Link
              href={ingredientPath(r)}
              className="flex items-baseline justify-between gap-3 py-2 text-ink no-underline hover:text-forest"
            >
              <span>{r.display_name}</span>
              <span className="shrink-0 text-xs text-muted">{r.meta}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
