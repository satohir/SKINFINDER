import type { Metadata } from "next";
import Link from "next/link";
import { Fill, LegalPage, List, Section } from "@/components/legal/Legal";
import { LEGAL } from "@/lib/operator";

export const metadata: Metadata = { title: "広告の表示について" };

export default function AdsPage() {
  const programs = LEGAL.affiliatePrograms;
  const usesAmazon = programs.some((p) => /amazon/i.test(p));
  return (
    <LegalPage
      title="広告の表示について"
      lead="SKIN FINDER は、アフィリエイト広告（成果報酬型の広告）で運営しています。広告と情報の関係について説明します。"
      updated={
        <>
          制定日：<Fill value={LEGAL.effectiveDate} label="制定日" />
        </>
      }
    >
      <Section title="アフィリエイト広告を利用しています">
        <p>
          商品ページの「購入先」のリンクは、アフィリエイト広告です。リンクから商品が購入されると、販売店やアフィリエイトのサービスから当サイトに報酬が支払われることがあります。
          広告のリンクには、すぐそばに「PR」と表示しています。
        </p>
        <p>
          参加しているサービス：
          {programs.length ? programs.join("、") : <Fill value={null} label="参加しているアフィリエイト" />}
        </p>
        {usesAmazon ? <p>Amazonのアソシエイトとして、当メンバーは適格販売により収入を得ています。</p> : null}
      </Section>

      <Section title="広告と情報の関係">
        <List
          items={[
            "商品検索の結果や、成分ページの「この成分を含む商品」の並び順は、広告の有無や報酬の額で変えていません。",
            "全成分・成分の説明は、メーカーや販売店から対価を受けて書いたものではありません。",
            "メーカーから商品の提供や記事の依頼を受けて書いたページはありません。今後そうしたページを作る場合は、そのページにはっきり表示します。",
            "肌ログの記録を集計して、商品の評価やランキングとして表示することはしません。",
            "定期購入を条件にした商品（「初回だけ安い」など）の広告は載せません。",
          ]}
        />
      </Section>

      <Section title="価格について">
        <p>
          商品ページに参考価格を出す場合、その価格は販売店（アフィリエイトのサービス）から提供された、ある時点の情報です。
          最新の価格や在庫は、リンク先の販売店のページでご確認ください。
        </p>
      </Section>

      <Section title="商標について">
        <p>
          掲載している商品名・ブランド名は、各社の商標または登録商標です。当サイトは各メーカー・ブランドと提携しておらず、各社が認めたものではありません。
          掲載についてのご意見は、<Link href="/takedown">掲載情報の削除・訂正のご依頼</Link>からお寄せください。
        </p>
      </Section>
    </LegalPage>
  );
}
