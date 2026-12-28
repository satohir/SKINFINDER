-- 安全重視の公開準備（削除依頼への対応・出典の種類・掲載項目の絞り込み）
--
-- 1. 出典の種類に「メーカーの許可」（maker_permission）を足す
--    取得経路は sources.source_type で表す：official_site＝メーカー公式サイト／package＝商品パッケージ（現物）／
--    maker_permission＝メーカーから掲載の許可を得た情報
-- 2. 化粧品か医薬部外品かの区分（products.product_kind）
-- 3. 削除依頼で非公開にした印（products / brands の takedown_at・takedown_note）と、依頼の控え（takedown_requests）
--    非公開にした商品は status = 'archived'。取り込みスクリプトをもう一度動かしても公開に戻らないよう、
--    takedown_at が入っている行は公開に戻さない（scripts/seed.mts）
-- 4. 公開する範囲を絞る
--    - 商品の版：公開するのは現行版だけ（パッケージ転記に置き換えた古い版は公開しない）
--    - 出典：公開中のデータから参照されているものだけ
--    - 非公開にした商品も、その商品を肌ログに登録していた本人には商品名とブランド名だけ見える（全成分は見えない）
-- 5. get_product_detail：参考価格はアフィリエイト（販売店）提供の価格だけを返す。版のメモ（change_notes）は返さない
--    （公式サイトの文言を含むことがあるため。管理用のメモとして残す）

-- 列挙型への値の追加は、同じトランザクションの中ではまだ使えない。このファイルでは使わない
alter type source_type add value if not exists 'maker_permission';

create type product_kind as enum ('cosmetic', 'quasi_drug');

alter table products
  add column product_kind  product_kind,          -- 化粧品／医薬部外品（パッケージの表示どおり。不明なら null）
  add column takedown_at   timestamptz,           -- 削除依頼などで非公開にした日時（入っていれば公開に戻さない）
  add column takedown_note text;                  -- 非公開にした理由の控え（公開しない）

alter table brands
  add column takedown_at   timestamptz,
  add column takedown_note text;

alter table products add constraint products_takedown_not_published
  check (takedown_at is null or status <> 'published');
alter table brands add constraint brands_takedown_not_published
  check (takedown_at is null or status <> 'published');

-- ---------------------------------------------------------------------------
-- 削除・訂正の依頼の控え（管理者だけ読める。依頼者の個人の連絡先は書かない）
-- ---------------------------------------------------------------------------
create table takedown_requests (
  id              uuid primary key default gen_random_uuid(),
  received_at     timestamptz not null default now(),
  requester_kind  text not null default 'maker'
                  check (requester_kind in ('maker', 'rights_holder', 'user', 'other')),
  requester_org   text,                  -- 会社名・ブランド名など（個人名・個人の連絡先は書かない）
  request_summary text not null,         -- 依頼の内容（どの商品・どの情報を、どうしてほしいか）
  reference       text,                  -- 受付の控え（メールの受信日時や件名など）
  action          text not null default 'unpublished'
                  check (action in ('unpublished', 'restored', 'corrected', 'declined', 'pending')),
  acted_at        timestamptz,
  product_ids     uuid[] not null default '{}',
  brand_ids       uuid[] not null default '{}',
  note            text,
  created_at      timestamptz not null default now()
);
create index takedown_requests_received_idx on takedown_requests (received_at desc);

alter table takedown_requests enable row level security;
create policy admin_all on takedown_requests for all to authenticated using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------------------
-- 公開範囲（RLS）
-- ---------------------------------------------------------------------------

-- 肌ログで本人が登録していた商品・版か（本人の行だけを見る。anon には常に false）
-- ポリシーから個人データの表を直接読まないよう、security definer の関数にまとめる
create or replace function viewer_has_product_history(p_product_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select (select auth.uid()) is not null
     and exists (select 1 from user_product_history h
                 where h.product_id = p_product_id and h.user_id = (select auth.uid()));
$$;

create or replace function viewer_has_brand_history(p_brand_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select (select auth.uid()) is not null
     and exists (select 1 from user_product_history h join products p on p.id = h.product_id
                 where p.brand_id = p_brand_id and h.user_id = (select auth.uid()));
$$;

create or replace function viewer_has_version_history(p_version_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select (select auth.uid()) is not null
     and exists (select 1 from user_product_history h
                 where h.version_id = p_version_id and h.user_id = (select auth.uid()));
$$;

revoke execute on function viewer_has_product_history(uuid) from public;
revoke execute on function viewer_has_brand_history(uuid) from public;
revoke execute on function viewer_has_version_history(uuid) from public;
grant execute on function viewer_has_product_history(uuid) to anon, authenticated;
grant execute on function viewer_has_brand_history(uuid) to anon, authenticated;
grant execute on function viewer_has_version_history(uuid) to anon, authenticated;

-- 商品：公開中のもの。非公開にした商品も、肌ログにその商品を登録していた本人には見える（商品名・ブランド名の表示用）
drop policy public_read on products;
create policy public_read on products for select to anon, authenticated
  using (status = 'published' or is_admin() or viewer_has_product_history(id));

drop policy public_read on brands;
create policy public_read on brands for select to anon, authenticated
  using (status = 'published' or is_admin() or viewer_has_brand_history(id));

-- 商品の版：公開中の商品の現行版だけ。肌ログで本人が使っていた古い版は本人にだけ見える
-- （非公開にした商品の版は、本人にも見せない）
drop policy public_read on product_versions;
create policy public_read on product_versions for select to anon, authenticated
  using (is_admin()
         or exists (select 1 from products p
                    where p.id = product_versions.product_id and p.status = 'published'
                      and (product_versions.is_current or viewer_has_version_history(product_versions.id))));

-- 全成分の行：上の版が見えるときだけ（product_versions の RLS がそのまま効く）
drop policy public_read on product_version_ingredients;
create policy public_read on product_version_ingredients for select to anon, authenticated
  using (exists (select 1 from product_versions v where v.id = product_version_ingredients.version_id));

-- 出典：公開中のデータから参照されているものだけ
drop policy public_read on sources;
create policy public_read on sources for select to anon, authenticated
  using (is_admin()
         or exists (select 1 from ingredient_sources s where s.source_id = sources.id)
         or exists (select 1 from product_versions v where v.source_id = sources.id)
         or exists (select 1 from product_prices pr where pr.source_id = sources.id));

-- ---------------------------------------------------------------------------
-- 商品詳細：掲載する項目を絞る
--   載せるもの：商品名・ブランド名・カテゴリ・容量・化粧品/医薬部外品の区分・全成分・出典（種類・発行元・日付）
--   載せないもの：公式サイト由来の参考価格、版のメモ（change_notes）
-- ---------------------------------------------------------------------------
create or replace function get_product_detail(p_slug text)
returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'id', p.id,
    'slug', p.slug,
    'name', p.name,
    'product_kind', p.product_kind,
    'brand', jsonb_build_object('name', b.name, 'official_url', b.official_url),
    'category', jsonb_build_object('slug', c.slug, 'name', c.name),
    'version', (
      select jsonb_build_object(
        'id', v.id,
        'version_label', v.version_label,
        'ingredient_text', v.ingredient_text,
        'capacity_value', v.capacity_value,
        'capacity_unit', v.capacity_unit,
        'verification_status', v.verification_status,
        'source', case when s.id is null then null else jsonb_build_object(
          'source_type', s.source_type, 'title', s.title, 'publisher', s.publisher,
          'source_url', s.source_url, 'retrieved_at', s.retrieved_at, 'checked_at', s.checked_at) end,
        'ingredients', coalesce((
          select jsonb_agg(jsonb_build_object(
                   'display_order', x.display_order,
                   'source_text', x.source_text,
                   'verification_status', x.verification_status,
                   'ingredient_id', i.id,
                   'ingredient_slug', i.slug,
                   'display_name', i.display_name,
                   'category', i.category)
                 order by x.display_order)
          from product_version_ingredients x
          left join ingredients i on i.id = x.ingredient_id
          where x.version_id = v.id), '[]'::jsonb))
      from product_versions v
      left join sources s on s.id = v.source_id
      where v.product_id = p.id and v.is_current
      limit 1),
    -- 参考価格は販売店（アフィリエイト提供の情報）由来のものだけ。公式サイトから写した価格は出さない
    'price', (
      select jsonb_build_object('price_yen', pr.price_yen, 'price_kind', pr.price_kind,
                                'tax_included', pr.tax_included, 'observed_at', pr.observed_at)
      from product_prices pr
      join sources s on s.id = pr.source_id and s.source_type = 'retailer'
      where pr.product_id = p.id
      order by pr.observed_at desc
      limit 1),
    'affiliate_links', coalesce((
      select jsonb_agg(jsonb_build_object('network', a.network, 'shop_name', a.shop_name, 'url', a.url)
                       order by a.shop_name)
      from affiliate_links a
      where a.product_id = p.id and a.is_active), '[]'::jsonb),
    'needs_pr_label', exists (select 1 from affiliate_links a where a.product_id = p.id and a.is_active)
  )
  from products p
  join brands b on b.id = p.brand_id
  join categories c on c.id = p.category_id
  where p.slug = p_slug and p.status = 'published';
$$;

grant execute on function get_product_detail(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 非公開にした商品は、肌ログに新しく登録できない（すでに登録していた記録はそのまま残る）
-- ---------------------------------------------------------------------------
create or replace function guard_history_product_published() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.product_id is not null
     and (tg_op = 'INSERT' or new.product_id is distinct from old.product_id)
     and not exists (select 1 from products p where p.id = new.product_id and p.status = 'published') then
    raise exception '公開を終了した商品は、新しく登録できません' using errcode = '22023';
  end if;
  return new;
end $$;
revoke execute on function guard_history_product_published() from public, anon, authenticated;

create trigger user_product_history_product_published
  before insert or update of product_id on user_product_history
  for each row execute function guard_history_product_published();
