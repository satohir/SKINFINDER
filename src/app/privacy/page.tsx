import type { Metadata } from "next";
import Link from "next/link";
import { Fill, LegalPage, List, Section } from "@/components/legal/Legal";
import { HOSTING, LEGAL, OPERATOR } from "@/lib/operator";

export const metadata: Metadata = { title: "プライバシーポリシー" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="プライバシーポリシー"
      lead="SKIN FINDER（以下「本サービス」）での、個人情報と肌ログの記録の扱いについて説明します。"
      updated={
        <>
          制定日：<Fill value={LEGAL.effectiveDate} label="制定日" />
        </>
      }
    >
      <Section title="1. 事業者">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          <dt className="text-muted">名称・氏名</dt>
          <dd>
            <Fill value={OPERATOR.name} label="運営者名" />
          </dd>
          <dt className="text-muted">住所</dt>
          <dd>{OPERATOR.address ?? "ご請求があれば、遅滞なくお知らせします。"}</dd>
          <dt className="text-muted">お問い合わせ</dt>
          <dd>
            <Fill value={OPERATOR.contactEmail} label="連絡先メール" />
          </dd>
        </dl>
        <p className="text-sm text-muted">法人の場合は、代表者の氏名もここに書きます。</p>
      </Section>

      <Section title="2. 取得する情報">
        <List
          items={[
            "アカウントの情報：メールアドレス、パスワード（パスワードは暗号化した形で保存され、運営者も元の文字列を見ることはできません）",
            "肌ログの記録：肌の状態（乾燥・皮脂・毛穴・肌荒れ・赤み・ごわつきの1〜5）、肌質、使った商品と使用期間・使い方、使用感、メモ、同意の記録",
            "利用の記録：アクセスした日時、IPアドレス、ブラウザの種類など（サーバーの記録として自動で残るもの）、ログイン状態を保つための Cookie",
            "お問い合わせの情報：お名前、会社名、メールアドレス、ご依頼の内容",
          ]}
        />
      </Section>

      <Section title="3. 健康に関する情報（要配慮個人情報）について">
        <p>
          本サービスは、病名、通院・治療、処方された薬などの健康に関する情報を集めることを目的としていません。
          肌ログのメモ欄には、こうした内容を書かないようお願いしています。
        </p>
        <p>
          それでも書かれた場合は、登録のときにいただいた同意に基づき、ご本人だけが見られる記録として保存します。
          運営者がその内容を読んで利用したり、集計に使ったりすることはありません。
        </p>
        <p>写真の保存機能は、現在はありません。</p>
      </Section>

      <Section title="4. 利用の目的">
        <List
          items={[
            "肌ログの記録を保存し、ご本人が表やグラフで振り返れるようにするため",
            "アカウントの管理、ログイン、本人確認、お問い合わせへの対応のため",
            "不正な利用を防ぎ、サービスを安全に提供するため",
            "サービスの改善のため（個人がわからない形に集計した数値だけを使います。メモの内容は使いません）",
          ]}
        />
        <p>
          肌ログの記録を集計して、商品ページなどで商品の評価として表示することはしません。
          記録を広告や販売のために第三者に渡すこともしません。
        </p>
      </Section>

      <Section title="5. 第三者への提供">
        <p>法令に基づく場合を除き、ご本人の同意なく個人情報を第三者に提供しません。</p>
      </Section>

      <Section title="6. 情報を保存・処理する場所（外国にある事業者のサービス）">
        <p>本サービスは、次の外部サービスを使って情報を保存・処理しています。</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          <dt className="text-muted">データベース・ログイン</dt>
          <dd>
            Supabase（Supabase, Inc.、米国）。保存先のリージョン：
            <Fill value={HOSTING.supabaseRegion} label="Supabase のリージョン" />
          </dd>
          <dt className="text-muted">サイトの配信</dt>
          <dd>
            Vercel（Vercel Inc.、米国）。処理を行うリージョン：
            <Fill value={HOSTING.vercelRegion} label="Vercel のリージョン" />
          </dd>
        </dl>
        <p>
          これらの事業者は米国の会社です。米国の個人情報の保護に関する制度を把握したうえで、次の「安全管理のための措置」を講じています。
          各国の制度の概要は、個人情報保護委員会のウェブサイトで公表されています。
        </p>
      </Section>

      <Section title="7. Cookie と外部への送信">
        <List
          items={[
            "ログイン状態を保つために、本サービス自身の Cookie を使います。",
            "現在、アクセス解析や広告のためのタグ（外部のサービスに利用者の情報を送るしくみ）は使っていません。使うことにした場合は、送信先・送る情報・目的をこのページでお知らせします。",
            "購入先のリンク（アフィリエイト広告）を押して移動した先のサイトでは、そのサイトやアフィリエイトのサービスが Cookie を使うことがあります。その扱いは、移動先のサイトの方針に従います。",
          ]}
        />
      </Section>

      <Section title="8. 安全管理のための措置">
        <List
          items={[
            "通信は暗号化（HTTPS）しています。",
            "肌ログの記録は、データベースの設定（行単位のアクセス制御）で、ご本人だけが読み書きできるようにしています。",
            "運営者がデータベースを扱うときの権限は、必要な範囲に限っています。",
          ]}
        />
      </Section>

      <Section title="9. 記録の書き出し・訂正・削除">
        <List
          items={[
            "肌ログの記録は、ログイン後の「設定」から、いつでも書き出せます。使用履歴ごとの削除や、毎日の記録の書き直しもご本人ができます。",
            <>
              アカウントを削除すると、肌ログの記録はすべて削除されます（匿名化して残すことはしません）。システムのバックアップには、最大
              <Fill value={LEGAL.backupRetention} label="バックアップの保存期間" />
              残ることがあり、その後消えます。
            </>,
            "そのほか、保有する個人情報の開示・訂正・利用停止などのご請求は、下記のお問い合わせ先で受け付けます。",
          ]}
        />
      </Section>

      <Section title="10. 年齢">
        <p>肌ログを使えるのは16歳以上の方です。</p>
      </Section>

      <Section title="11. このポリシーの変更">
        <p>
          必要に応じてこのポリシーを変更することがあります。大切な変更のときは、本サービス上でお知らせし、必要な場合はあらためて同意をいただきます。
        </p>
      </Section>

      <Section title="お問い合わせ">
        <p>
          <Fill value={OPERATOR.contactEmail} label="連絡先メール" />
          （<Link href="/takedown">掲載情報の削除・訂正のご依頼</Link>も同じ連絡先です）
        </p>
      </Section>
    </LegalPage>
  );
}
