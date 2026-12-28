/** Supabase の接続先（.env.local）。どちらかが空なら、原因の調べ方つきのエラーにする */
export function supabaseEnv(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) {
    throw new Error(
      "Supabase の接続先が読み込めていません。.env.local に NEXT_PUBLIC_SUPABASE_URL と NEXT_PUBLIC_SUPABASE_ANON_KEY を入れてから、npm run dev を起動し直してください。" +
        "うまくいかないときは npm run env:check で .env.local の名前・文字コード・中身を確かめられます（README の手順2）。",
    );
  }
  return { url, key };
}
