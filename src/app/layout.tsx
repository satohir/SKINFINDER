import type { Metadata } from "next";
import { Noto_Sans_JP, Shippori_Mincho_B1 } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DataNotice } from "@/components/DataNotice";
import { INDEXING_ENABLED, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const notoSansJp = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  weight: ["400", "500", "700"],
  preload: false,
  display: "swap",
});

const shipporiMincho = Shippori_Mincho_B1({
  variable: "--font-shippori-mincho",
  weight: ["500", "700"],
  preload: false,
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SKIN FINDER｜あなたの肌を、いちばん知っているのはあなた。",
    template: "%s｜SKIN FINDER",
  },
  description:
    "使った化粧品とその日の肌を記録する MY SKIN LOG と、全成分・出典つきの化粧品成分データベース。",
  openGraph: { siteName: SITE_NAME, locale: "ja_JP", type: "website" },
  // 公開の準備ができるまでは検索に載せない（SITE_INDEXING=on で解除。lib/site.ts）
  robots: INDEXING_ENABLED ? undefined : { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={`${notoSansJp.variable} ${shipporiMincho.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-paper text-ink">
        <DataNotice />
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
