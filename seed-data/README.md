# seed-data（開発用データの置き場所）

このフォルダに取込用のCSVを置いてから `npm run db:seed -- --publish` を実行します。
CSVは Git に入りません（`.gitignore` で除外）。

必要なファイル（列名はスキーマと同じ）:

- sources.csv / brands.csv / categories.csv / products.csv / product_versions.csv
- ingredients.csv / product_version_ingredients.csv
- （あれば）ingredient_aliases.csv / ingredient_sources.csv / product_prices.csv

`_` で始まる確認用ファイル（`_review_*.csv` など）は取り込みません。

## なぜリポジトリに入れないか

全成分の掲載方法（どこから取得したものを公開してよいか）は、専門家への確認が終わるまで未確定です。
今あるCSVはメーカー公式サイトから抽出した下書きで、出典サイトの利用規約に再掲載・複製を禁じる記載があるものを含みます。
そのため、開発用として手元だけで使い、公開リポジトリや本番DBには入れないでください。
