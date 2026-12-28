-- 成分ページを検索から来る人の入口にするための変更
--
-- 1. ingredients.slug：成分ページの URL（/ingredients/glycerin など）
--    INCI名があれば INCI名から、なければ表示名称から一度だけ作る。あとから INCI名や表示名称を
--    直しても slug は変えない（URL が変わると検索エンジンの評価とリンクが切れるため）。
--    取り込み用 CSV には slug 列を足さない（CSV の形式はそのまま）。
-- 2. get_ingredient_page：成分ページ1枚ぶんのデータ（関連成分・一緒に配合される成分・全成分表示での位置）
-- 3. search_ingredients / get_product_detail：成分へのリンクに slug を使えるよう slug を返す

-- ---------------------------------------------------------------------------
-- slug
-- ---------------------------------------------------------------------------
alter table ingredients add column slug text;

-- INCI名 → "glycerin"、"PEG/PPG-14/7 Dimethyl Ether" → "peg-ppg-14-7-dimethyl-ether"
-- INCI名がない成分は表示名称から："酵母エキス(3)" → "酵母エキス-3"
create or replace function ingredient_slug_base(p_inci text, p_display_name text) returns text
language sql immutable parallel safe as $$
  select case
    when nullif(trim(p_inci), '') is not null then
      trim(both '-' from regexp_replace(lower(normalize(p_inci, NFKC)), '[^a-z0-9]+', '-', 'g'))
    else
      trim(both '-' from regexp_replace(lower(normalize(coalesce(p_display_name, ''), NFKC)),
                                        '[[:space:]/\\()\[\],.、。・+&''"?#%:;*<>|]+', '-', 'g'))
  end;
$$;

create or replace function ingredients_set_slug() returns trigger
language plpgsql set search_path = public as $$
declare
  base text;
begin
  if new.slug is not null and new.slug <> '' then
    return new;
  end if;
  base := ingredient_slug_base(new.inci_name, new.display_name);
  if base is null or base = '' then
    new.slug := null;
    return new;
  end if;
  if exists (select 1 from ingredients i where i.slug = base and i.id <> new.id) then
    base := base || '-' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  new.slug := base;
  return new;
end;
$$;

-- 取り込みスクリプトは CSV にない列（slug）を更新しないので、一度ついた slug はそのまま残る
create trigger ingredients_set_slug
  before insert or update of inci_name, display_name, slug on ingredients
  for each row execute function ingredients_set_slug();

-- 既存の行に slug をつける（同じ slug になる行があれば、後の行に id の一部を足す）
do $$
declare
  r record;
begin
  for r in select id from ingredients where slug is null order by created_at, id loop
    update ingredients set slug = null where id = r.id;  -- トリガーで slug が入る
  end loop;
end;
$$;

create unique index ingredients_slug_uidx on ingredients (slug) where slug is not null;

-- ---------------------------------------------------------------------------
-- 成分ページのデータ
-- ---------------------------------------------------------------------------
-- p_key は slug か id（UUID の文字列）。id で来た場合も同じものを返し、画面側で slug の URL に転送する。
create or replace function get_ingredient_page(p_key text)
returns jsonb
language sql stable security invoker set search_path = public as $$
  with target as (
    select i.*
    from ingredients i
    where i.slug = p_key
       or i.id = case when p_key ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                      then p_key::uuid end
    limit 1
  ),
  -- 現行版（is_current）にこの成分を含む商品の版
  mine as (
    select distinct on (v.product_id) v.id as version_id, v.product_id, x.display_order,
           (select count(*) from product_version_ingredients y where y.version_id = v.id) as total
    from product_version_ingredients x
    join product_versions v on v.id = x.version_id and v.is_current
    join target t on t.id = x.ingredient_id
    order by v.product_id, x.display_order
  ),
  counts as (
    select x.ingredient_id, count(distinct v.product_id)::int as product_count
    from product_version_ingredients x
    join product_versions v on v.id = x.version_id and v.is_current
    where x.ingredient_id is not null
    group by x.ingredient_id
  )
  select jsonb_build_object(
    'id', t.id,
    'slug', t.slug,
    'display_name', t.display_name,
    'inci_name', t.inci_name,
    'category', t.category,
    'function_description', t.function_description,
    'description', t.description,
    'detail_description', t.detail_description,
    'verification_status', t.verification_status,
    'checked_at', t.checked_at,
    'updated_at', t.updated_at,
    'aliases', coalesce((
      select jsonb_agg(jsonb_build_object('alias_name', a.alias_name, 'alias_kind', a.alias_kind)
                       order by a.alias_name)
      from ingredient_aliases a where a.ingredient_id = t.id), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('field', isrc.field, 'source_type', s.source_type,
                                          'title', s.title, 'source_url', s.source_url,
                                          'retrieved_at', s.retrieved_at)
                       order by s.title)
      from ingredient_sources isrc join sources s on s.id = isrc.source_id
      where isrc.ingredient_id = t.id), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(row_to_json(q)::jsonb order by q.category_id, q.brand_name, q.name)
      from (
        select p.slug, p.name, b.name as brand_name, c.name as category_name, c.id as category_id,
               m.display_order, m.total::int as ingredient_total
        from mine m
        join products p on p.id = m.product_id
        join brands b on b.id = p.brand_id
        join categories c on c.id = p.category_id
      ) q), '[]'::jsonb),
    -- 全成分表示のどのあたりに書かれているか（前から3分の1ずつ）。登録商品の事実だけを数える
    'position', (
      select jsonb_build_object(
        'front', count(*) filter (where m.display_order::numeric / m.total <= 1.0 / 3),
        'middle', count(*) filter (where m.display_order::numeric / m.total > 1.0 / 3
                                     and m.display_order::numeric / m.total <= 2.0 / 3),
        'back', count(*) filter (where m.display_order::numeric / m.total > 2.0 / 3))
      from mine m where m.total > 0),
    -- 同じ分類の成分（配合商品が多い順）
    'same_category', coalesce((
      select jsonb_agg(jsonb_build_object('slug', r.slug, 'id', r.id, 'display_name', r.display_name,
                                          'product_count', r.product_count)
                       order by r.product_count desc, r.display_name)
      from (
        select i.slug, i.id, i.display_name, coalesce(ct.product_count, 0) as product_count
        from ingredients i
        left join counts ct on ct.ingredient_id = i.id
        where i.category = t.category and i.id <> t.id
        order by coalesce(ct.product_count, 0) desc, i.display_name
        limit 8
      ) r), '[]'::jsonb),
    -- よく一緒に配合されている成分（同じ商品に入っている数が多い順）
    'co_occurring', coalesce((
      select jsonb_agg(jsonb_build_object('slug', r.slug, 'id', r.id, 'display_name', r.display_name,
                                          'shared', r.shared)
                       order by r.shared desc, r.display_name)
      from (
        select i.slug, i.id, i.display_name, count(distinct m.product_id)::int as shared
        from mine m
        join product_version_ingredients y on y.version_id = m.version_id
        join ingredients i on i.id = y.ingredient_id
        where i.id <> t.id
        group by i.slug, i.id, i.display_name
        order by count(distinct m.product_id) desc, i.display_name
        limit 8
      ) r), '[]'::jsonb)
  )
  from target t;
$$;

-- ---------------------------------------------------------------------------
-- 既存の関数に slug を足す
-- ---------------------------------------------------------------------------
drop function search_ingredients(text, int);
create function search_ingredients(q text default null, max_rows int default 50)
returns table (
  id uuid,
  slug text,
  display_name text,
  inci_name text,
  category text,
  matched_alias text,
  product_count int,
  verification_status verification_status
)
language sql stable security invoker set search_path = public as $$
  with qn as (select norm_text(q) as v),
  hits as (
    select i.id,
           null::text as matched_alias,
           case when norm_text(i.display_name) = (select v from qn)
                  or norm_text(i.inci_name) = (select v from qn) then 0 else 1 end as rank
    from ingredients i
    where (select v from qn) = ''
       or strpos(norm_text(i.display_name), (select v from qn)) > 0
       or strpos(norm_text(i.inci_name), (select v from qn)) > 0
    union all
    select a.ingredient_id,
           a.alias_name,
           case when norm_text(a.alias_name) = (select v from qn) then 0 else 1 end
    from ingredient_aliases a
    where (select v from qn) <> ''
      and strpos(norm_text(a.alias_name), (select v from qn)) > 0
  ),
  best as (
    select distinct on (h.id) h.id, h.matched_alias, h.rank
    from hits h
    order by h.id, h.rank, h.matched_alias nulls first
  )
  select i.id, i.slug, i.display_name, i.inci_name, i.category, b.matched_alias,
         (select count(distinct v.product_id)::int
            from product_version_ingredients x
            join product_versions v on v.id = x.version_id and v.is_current
           where x.ingredient_id = i.id) as product_count,
         i.verification_status
  from best b
  join ingredients i on i.id = b.id
  order by b.rank, product_count desc, i.display_name
  -- 一覧（q なし）で辞典の全件を出せるよう上限を 1000 に（成分ページへの内部リンクを切らさないため）
  limit greatest(1, least(coalesce(max_rows, 50), 1000));
$$;

create or replace function get_product_detail(p_slug text)
returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'id', p.id,
    'slug', p.slug,
    'name', p.name,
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
        'change_notes', v.change_notes,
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
    'price', (
      select jsonb_build_object('price_yen', pr.price_yen, 'price_kind', pr.price_kind,
                                'tax_included', pr.tax_included, 'observed_at', pr.observed_at)
      from product_prices pr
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
  where p.slug = p_slug;
$$;

revoke execute on function ingredients_set_slug() from public, anon, authenticated;
grant execute on function ingredient_slug_base(text, text) to anon, authenticated;
grant execute on function get_ingredient_page(text) to anon, authenticated;
grant execute on function search_ingredients(text, int) to anon, authenticated;
grant execute on function get_product_detail(text) to anon, authenticated;
