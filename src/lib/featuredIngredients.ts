// 成分辞典の一覧で先に見せる成分（slug）。
// 検索でよく調べられていると見込んだ成分で、説明を手厚くしている。選んだ理由は PR #5 の本文を参照。
// 検索量の実数ではなく推定なので、公開後は Search Console の表示回数を見て入れ替える。
export const FEATURED_INGREDIENT_SLUGS = [
  // 美容成分として名前で調べられやすいもの
  "niacinamide",
  "tranexamic-acid",
  "dipotassium-glycyrrhizate",
  "ceramide-np",
  "sodium-hyaluronate",
  "ascorbyl-glucoside",
  "retinyl-palmitate",
  "squalane",
  "ectoin",
  "soluble-collagen",
  "tocopherol",
  // 「肌に悪い？」と気にして調べられやすいもの
  "glycerin",
  "butylene-glycol",
  "phenoxyethanol",
  "dimethicone",
  "alcohol",
  "methylparaben",
  "petrolatum",
  "mineral-oil",
  "fragrance",
] as const;
