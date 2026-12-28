/**
 * 削除依頼を受けた商品を、すぐに非公開にするスクリプト。
 *
 *   npm run takedown -- --product curel-lotion3 --org "花王" --summary "全成分の掲載をやめてほしい" --ref "2027-01-05 受信メール"
 *   npm run takedown -- --brand "キュレル" --org "花王" --summary "ブランドの全商品を外してほしい"
 *   npm run takedown -- --list                                    # 非公開にした商品の一覧
 *   npm run takedown -- --restore --product curel-lotion3 --summary "許可が出たので戻す"
 *   …どれも --dry-run を付けると、DBを変えずに対象だけ表示します
 *
 * 非公開にすると：
 * - products.status = 'archived'、takedown_at に日時、takedown_note に理由（公開しない）
 * - 商品ページ・商品検索・成分ページの「含む商品」・サイトマップから消える（RLS で見えなくなる）
 * - 全成分・出典の行はDBに残るが、誰からも見えない（管理者を除く）
 * - 肌ログにその商品を登録していた人には、商品名とブランド名だけ見える（全成分は見えない）
 * - 依頼の控えを takedown_requests に、変更を change_logs に残す
 * - takedown_at が入っている商品は、npm run db:seed -- --publish でも公開に戻らない
 *
 * クラウドのDB（本番）を変えるときは、DATABASE_URL をクラウドの接続文字列にして --allow-remote を付けます。
 * NEXT_PUBLIC_SITE_URL と REVALIDATE_SECRET を設定しておくと、最後に公開中のサイトのキャッシュも消します。
 */
import type pg from "pg";
import { dbUrl, logChange, parseArgs, purgeSiteCache, withTransaction } from "./lib/db.mts";

const HELP = `使い方:
  npm run takedown -- --product <slug> [--product <slug> ...] --summary "依頼の内容" [--org "会社名"] [--ref "受付の控え"] [--kind maker|rights_holder|user|other]
  npm run takedown -- --brand "<ブランド名>" --summary "依頼の内容" [--org ...]
  npm run takedown -- --restore --product <slug> --summary "戻す理由"
  npm run takedown -- --list
  共通: [--dry-run] [--allow-remote]
  ※ 依頼者の個人名・個人の連絡先は書かないでください（会社名・ブランド名まで）。`;

const KINDS = ["maker", "rights_holder", "user", "other"];

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  brand_id: string;
  brand_name: string;
  status: string;
  takedown_at: string | null;
}

async function findProducts(client: pg.PoolClient, slugs: string[], brands: string[]): Promise<ProductRow[]> {
  const { rows } = await client.query<ProductRow>(
    `select p.id, p.slug, p.name, p.brand_id, b.name as brand_name, p.status, p.takedown_at
       from products p join brands b on b.id = p.brand_id
      where p.slug = any($1::text[]) or b.name = any($2::text[])
      order by b.name, p.name`,
    [slugs, brands],
  );
  const missingSlugs = slugs.filter((s) => !rows.some((r) => r.slug === s));
  if (missingSlugs.length) throw new Error(`見つからない商品があります: ${missingSlugs.join(", ")}`);
  const missingBrands = brands.filter((b) => !rows.some((r) => r.brand_name === b));
  if (missingBrands.length) throw new Error(`商品が1件もないブランドです: ${missingBrands.join(", ")}`);
  return rows;
}

async function list(client: pg.PoolClient) {
  const { rows } = await client.query(
    `select b.name as brand, p.name, p.slug, p.status, p.takedown_at, p.takedown_note
       from products p join brands b on b.id = p.brand_id
      where p.takedown_at is not null
      order by p.takedown_at desc`,
  );
  if (rows.length === 0) {
    console.log("非公開にした商品はありません。");
  } else {
    console.log("非公開にした商品:");
    for (const r of rows) {
      console.log(`- ${r.brand} ${r.name}（${r.slug}）${new Date(r.takedown_at).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" })}　${r.takedown_note ?? ""}`);
    }
  }
  const { rows: reqs } = await client.query(
    `select received_at, requester_org, request_summary, action from takedown_requests order by received_at desc limit 20`,
  );
  if (reqs.length) {
    console.log("\n最近の依頼の控え:");
    for (const r of reqs) {
      console.log(`- ${new Date(r.received_at).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" })}　${r.requester_org ?? "（未記入）"}　${r.action}　${r.request_summary}`);
    }
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2), ["list", "restore", "dry-run", "allow-remote", "help"], [
    "product",
    "brand",
    "summary",
    "org",
    "ref",
    "kind",
  ]);
  if (args.flag("help")) {
    console.log(HELP);
    return;
  }
  const url = dbUrl(args.flag("allow-remote"));
  const dryRun = args.flag("dry-run");

  if (args.flag("list")) {
    await withTransaction(url, true, list);
    return;
  }

  const slugs = args.all("product");
  const brandNames = args.all("brand");
  const summary = args.one("summary")?.trim();
  const kind = args.one("kind") ?? "maker";
  if (slugs.length === 0 && brandNames.length === 0) throw new Error(`--product か --brand を指定してください\n\n${HELP}`);
  if (!summary) throw new Error('--summary "依頼の内容" を書いてください（控えとして残します）');
  if (!KINDS.includes(kind)) throw new Error(`--kind は ${KINDS.join(" / ")} のどれかです`);
  if (args.flag("restore") && brandNames.length) throw new Error("戻すときは --product で1件ずつ指定してください（確認のため）");

  await withTransaction(url, dryRun, async (client) => {
    const products = await findProducts(client, slugs, brandNames);
    const now = new Date().toISOString();

    if (args.flag("restore")) {
      console.log("公開に戻す商品:");
      for (const p of products) {
        console.log(`- ${p.brand_name} ${p.name}（${p.slug}）`);
        const after = { status: "published", takedown_at: null, takedown_note: null };
        await client.query(
          `update products set status = 'published', takedown_at = null, takedown_note = null, updated_at = now() where id = $1`,
          [p.id],
        );
        await logChange(client, "products", p.id, "update", { status: p.status, takedown_at: p.takedown_at }, after);
      }
      // ブランドが非公開なら、商品を戻しても見えないので一緒に戻す
      const brandIds = [...new Set(products.map((p) => p.brand_id))];
      await client.query(
        `update brands set status = 'published', takedown_at = null, takedown_note = null, updated_at = now() where id = any($1::uuid[]) and status <> 'published'`,
        [brandIds],
      );
      await client.query(
        `insert into takedown_requests (requester_kind, requester_org, request_summary, reference, action, acted_at, product_ids)
         values ($1, $2, $3, $4, 'restored', $5, $6)`,
        [kind, args.one("org") ?? null, summary, args.one("ref") ?? null, now, products.map((p) => p.id)],
      );
      return;
    }

    console.log("非公開にする商品:");
    for (const p of products) {
      const already = p.takedown_at ? "（すでに非公開）" : "";
      console.log(`- ${p.brand_name} ${p.name}（${p.slug}）${already}`);
      if (p.takedown_at) continue;
      await client.query(
        `update products set status = 'archived', takedown_at = $2, takedown_note = $3, updated_at = now() where id = $1`,
        [p.id, now, summary],
      );
      await logChange(client, "products", p.id, "update", { status: p.status }, { status: "archived", takedown_at: now });
    }

    // ブランド指定のときは、ブランドも非公開にする（ブランド名の一覧などからも消すため）
    let brandIds: string[] = [];
    if (brandNames.length) {
      const { rows } = await client.query<{ id: string; status: string }>(
        `select id, status from brands where name = any($1::text[])`,
        [brandNames],
      );
      brandIds = rows.map((r) => r.id);
      for (const b of rows) {
        await client.query(
          `update brands set status = 'archived', takedown_at = coalesce(takedown_at, $2), takedown_note = $3, updated_at = now() where id = $1`,
          [b.id, now, summary],
        );
        await logChange(client, "brands", b.id, "update", { status: b.status }, { status: "archived", takedown_at: now });
      }
    }

    await client.query(
      `insert into takedown_requests (requester_kind, requester_org, request_summary, reference, action, acted_at, product_ids, brand_ids)
       values ($1, $2, $3, $4, 'unpublished', $5, $6, $7)`,
      [kind, args.one("org") ?? null, summary, args.one("ref") ?? null, now, products.map((p) => p.id), brandIds],
    );
  });

  if (dryRun) {
    console.log("\n（--dry-run なので、DBは変えていません）");
  } else {
    console.log("\nDBを変えました。");
    await purgeSiteCache();
    console.log("・依頼者への返信（対応した内容と日時）を忘れずに。");
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
