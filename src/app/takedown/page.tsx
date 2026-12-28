import type { Metadata } from "next";
import Link from "next/link";
import { Fill, LegalPage, List, Section } from "@/components/legal/Legal";
import { OPERATOR, takedownMailto } from "@/lib/operator";

export const metadata: Metadata = {
  title: "掲載情報の削除・訂正のご依頼",
  description: "メーカー・権利者の方、利用者の方から、SKIN FINDER に掲載している情報の削除・訂正のご依頼を受け付けています。",
};

export default function TakedownPage() {
  const mailto = takedownMailto();
  return (
    <LegalPage
      title="掲載情報の削除・訂正のご依頼"
      lead="メーカー・ブランドの方、権利をお持ちの方、利用者の方から、SKIN FINDER に掲載している情報の削除・訂正のご依頼を受け付けています。"
    >
      <Section title="メーカー・権利者の方へ">
        <p>
          SKIN FINDER は、化粧品の全成分と成分の一般的な情報を整理して紹介するサイトです。
          掲載している商品について、掲載の取りやめや内容の訂正をご希望の場合は、下記からご連絡ください。
        </p>
        <p>
          <strong>削除のご依頼をいただいた商品は、内容を確認でき次第、理由を問わず速やかに非公開にします。</strong>
          非公開にした商品は、商品ページ・商品検索・成分ページの商品一覧のどこにも表示されなくなります。
          対応が済んだら、受付のご連絡先にお知らせします。
        </p>
      </Section>

      <Section title="掲載している情報と、その出典">
        <p>商品ページに載せているのは、次の項目だけです。</p>
        <List
          items={[
            "商品名・ブランド名・カテゴリ",
            "容量",
            "化粧品か医薬部外品かの区分",
            "全成分（表示されている順のまま）と、その成分名を成分辞典の名前にそろえた一覧",
            "情報の出典（取得経路・取得日）",
          ]}
        />
        <p>
          商品の写真・パッケージのデザイン・キャッチコピー・商品の説明文・効果をうたう文言は載せていません。
          全成分は、商品パッケージの表示から転記するか、メーカー公式サイトに掲載された表示をもとにしています。
          出典の種類は各商品ページの「情報の出典」に書いています。メーカー公式サイトをもとにした情報は、順次、商品パッケージの表示からの転記に置き換えています。
        </p>
        <p>成分の説明文は当サイトが独自に書いたもので、メーカーの説明文を写したものではありません。</p>
      </Section>

      <Section title="ご依頼の方法">
        <p>次の内容を添えて、メールでご連絡ください。</p>
        <List
          items={[
            "対象のページの URL（商品ページなど）",
            "ご依頼の内容（削除・訂正・その他）",
            "会社名・ブランド名（メーカー・権利者の方）",
            "ご担当者のお名前と、返信先",
          ]}
        />
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-md bg-paper p-4 text-sm">
          <dt className="text-muted">メール</dt>
          <dd>
            {mailto ? <a href={mailto}>{OPERATOR.contactEmail}</a> : <Fill value={null} label="連絡先メール" />}
          </dd>
          {OPERATOR.takedownFormUrl ? (
            <>
              <dt className="text-muted">フォーム</dt>
              <dd>
                <a href={OPERATOR.takedownFormUrl} target="_blank" rel="noopener noreferrer">
                  受付フォームを開く
                </a>
              </dd>
            </>
          ) : null}
          <dt className="text-muted">運営者</dt>
          <dd>
            <Fill value={OPERATOR.name} label="運営者名" />
          </dd>
        </dl>
        <p className="text-sm text-muted">
          いただいた連絡先は、このご依頼への対応のためだけに使います。詳しくは<Link href="/privacy">プライバシーポリシー</Link>をご覧ください。
        </p>
      </Section>

      <Section title="利用者の方へ">
        <p>
          全成分の誤り、表示の変更（リニューアル）、成分の説明のわかりにくい点などにお気づきのときも、同じ連絡先からお知らせください。
          お手元の商品パッケージの表示と違う場合は、パッケージの表示が正しい情報です。
        </p>
        <p>肌ログの記録の削除は、ログイン後の「設定」からいつでもできます（アカウントを削除すると、記録はすべて削除されます）。</p>
      </Section>
    </LegalPage>
  );
}
