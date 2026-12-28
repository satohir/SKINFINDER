-- 第1段階（公開DB）の読み取り用関数
-- すべて security invoker なので、呼び出した人の権限と RLS がそのまま効く（公開中のデータだけが返る）。
-- 文字の比較は NFKC 正規化＋小文字化で行う（全角「ＢＧ」と半角「BG」を同じに扱う）。

create or replace function norm_text(t text) returns text
language sql immutable parallel safe as $$
  select lower(normalize(coalesce(t, ''), NFKC));
$$;

-- 成分名（表示名称・INCI名・別名）から成分を探す。完全一致を先に、部分一致を後に並べる。
create or replace function search_ingredients(q text default null, max_rows int default 50)
returns table (
  id uuid,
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
  select i.id, i.display_name, i.inci_name, i.category, b.matched_alias,
         (select count(distinct v.product_id)::int
            from product_version_ingredients x
            join product_versions v on v.id = x.version_id and v.is_current
           where x.ingredient_id = i.id) as product_count,
         i.verification_status
  from best b
  join ingredients i on i.id = b.id
  order by b.rank, product_count desc, i.display_name
  limit greatest(1, least(coalesce(max_rows, 50), 200));
$$;

-- 入力された成分名を成分マスターの id にそろえる（表示名称・INCI名・別名の完全一致）。
-- 見つからなかった名前は ingredient_id が null で返る。
create or replace function resolve_ingredient_names(names text[])
returns table (input text, ingredient_id uuid, display_name text)
language sql stable security invoker set search_path = public as $$
  select n.input, m.id, m.display_name
  from unnest(names) with ordinality as n(input, ord)
  left join lateral (
    select i.id, i.display_name
    from ingredients i
    where norm_text(i.display_name) = norm_text(n.input)
       or norm_text(i.inci_name) = norm_text(n.input)
       or exists (select 1 from ingredient_aliases a
                   where a.ingredient_id = i.id and norm_text(a.alias_name) = norm_text(n.input))
    order by i.display_name
    limit 1
  ) m on true
  where btrim(coalesce(n.input, '')) <> ''
  order by n.ord;
$$;

-- 商品検索：名前・ブランド（部分一致）、カテゴリ、含む成分（すべて含む）、含まない成分（どれも含まない）。
-- 判定は現行版（is_current）の全成分で行う。未照合の成分は判定できないため、件数を返して画面で注意を出す。
create or replace function search_products(
  q text default null,
  category_slug text default null,
  include_ids uuid[] default null,
  exclude_ids uuid[] default null
)
returns table (
  id uuid,
  slug text,
  name text,
  brand_name text,
  category_slug text,
  category_name text,
  ingredient_count int,
  unmatched_count int,
  verification_status verification_status
)
language sql stable security invoker set search_path = public as $$
  select p.id, p.slug, p.name, b.name, c.slug, c.name,
         (select count(*)::int from product_version_ingredients x where x.version_id = v.id),
         (select count(*)::int from product_version_ingredients x where x.version_id = v.id and x.ingredient_id is null),
         v.verification_status
  from products p
  join brands b on b.id = p.brand_id
  join categories c on c.id = p.category_id
  left join product_versions v on v.product_id = p.id and v.is_current
  where (norm_text(q) = ''
         or strpos(norm_text(p.name), norm_text(q)) > 0
         or strpos(norm_text(p.name_kana), norm_text(q)) > 0
         or strpos(norm_text(b.name), norm_text(q)) > 0
         or strpos(norm_text(b.name_kana), norm_text(q)) > 0)
    and (search_products.category_slug is null or c.slug = search_products.category_slug)
    and (coalesce(cardinality(include_ids), 0) = 0
         or not exists (
           select 1 from unnest(include_ids) as need(iid)
           where not exists (select 1 from product_version_ingredients x
                              where x.version_id = v.id and x.ingredient_id = need.iid)))
    and (coalesce(cardinality(exclude_ids), 0) = 0
         or not exists (select 1 from product_version_ingredients x
                         where x.version_id = v.id and x.ingredient_id = any (exclude_ids)))
  order by c.id, b.name, p.name;
$$;

-- 商品詳細（slug 指定）。現行版の全成分・出典・参考価格・購入先リンク・PR表記の要否を1回で返す。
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

-- 成分詳細。別名・出典と、この成分を含む商品（現行版）を返す。
create or replace function get_ingredient_detail(p_id uuid)
returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'id', i.id,
    'display_name', i.display_name,
    'inci_name', i.inci_name,
    'category', i.category,
    'function_description', i.function_description,
    'description', i.description,
    'detail_description', i.detail_description,
    'verification_status', i.verification_status,
    'checked_at', i.checked_at,
    'aliases', coalesce((
      select jsonb_agg(jsonb_build_object('alias_name', a.alias_name, 'alias_kind', a.alias_kind)
                       order by a.alias_name)
      from ingredient_aliases a where a.ingredient_id = i.id), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('field', isrc.field, 'source_type', s.source_type,
                                          'title', s.title, 'source_url', s.source_url,
                                          'retrieved_at', s.retrieved_at)
                       order by s.title)
      from ingredient_sources isrc join sources s on s.id = isrc.source_id
      where isrc.ingredient_id = i.id), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(row_to_json(t)::jsonb order by t.category_id, t.brand_name, t.name)
      from (
        select distinct p.slug, p.name, b.name as brand_name, c.name as category_name, c.id as category_id
        from product_version_ingredients x
        join product_versions v on v.id = x.version_id and v.is_current
        join products p on p.id = v.product_id
        join brands b on b.id = p.brand_id
        join categories c on c.id = p.category_id
        where x.ingredient_id = i.id
      ) t), '[]'::jsonb)
  )
  from ingredients i
  where i.id = p_id;
$$;

grant execute on function norm_text(text) to anon, authenticated;
grant execute on function search_ingredients(text, int) to anon, authenticated;
grant execute on function resolve_ingredient_names(text[]) to anon, authenticated;
grant execute on function search_products(text, text, uuid[], uuid[]) to anon, authenticated;
grant execute on function get_product_detail(text) to anon, authenticated;
grant execute on function get_ingredient_detail(uuid) to anon, authenticated;
