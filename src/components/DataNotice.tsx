/** 開発用データを表示していることを知らせる帯。NEXT_PUBLIC_DATA_NOTICE=dev のときだけ出る。 */
export function DataNotice() {
  if (process.env.NEXT_PUBLIC_DATA_NOTICE !== "dev") return null;
  return (
    <div role="note" className="bg-terracotta-deep px-4 py-1.5 text-center text-xs text-white">
      開発用の画面です。表示している商品・成分データは確認前の下書きで、公開用ではありません。
    </div>
  );
}
