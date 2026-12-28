-- SKIN FINDER スキーマ たたき台 v0.1（Supabase / PostgreSQL 15以上）
create extension if not exists pg_trgm;

-- ===== 共通の型 =====
create type verification_status as enum ('unverified', 'needs_review', 'verified', 'rejected');
create type publish_status      as enum ('draft', 'published', 'archived');
create type source_type         as enum ('official_site', 'package', 'retailer', 'government', 'literature', 'other');
create type capacity_unit       as enum ('ml', 'g');
create type usage_status        as enum ('using', 'ended', 'stopped');
create type usage_timing        as enum ('morning', 'night', 'both');
create type usage_frequency     as enum ('daily', 'several_per_week', 'weekly', 'occasional', 'other');
create type skin_type           as enum ('dry', 'oily', 'combination', 'normal', 'sensitive', 'unknown');
create type skin_log_kind       as enum ('start', 'daily', 'end');
create type repurchase_intent   as enum ('yes', 'maybe', 'no');
create type ending_reason       as enum ('used_up', 'texture', 'not_suited', 'switched', 'price', 'other');
create type affiliate_network   as enum ('rakuten', 'amazon', 'a8', 'valuecommerce', 'moshimo', 'other');

-- updated_at 自動更新
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

-- ===== 公開データ =====
create table sources (
  id           uuid primary key default gen_random_uuid(),
  source_url   text,
  source_type  source_type not null,
  title        text,
  publisher    text,
  retrieved_at timestamptz not null,
  checked_at   timestamptz,
  notes        text,
  created_at   timestamptz not null default now()
);

create table brands (
  id           uuid primary key default gen_random_uuid(),
  name         text not null unique,
  name_kana    text,
  official_url text,
  status       publish_status not null default 'draft',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table categories (
  id         smallint primary key,
  slug       text not null unique,   -- lotion / serum / emulsion / cream
  name       text not null,
  sort_order smallint not null default 0
);

create table products (
  id          uuid primary key default gen_random_uuid(),
  brand_id    uuid not null references brands(id) on delete restrict,
  category_id smallint not null references categories(id) on delete restrict,
  name        text not null,
  name_kana   text,
  slug        text not null unique,
  status      publish_status not null default 'draft',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (brand_id, name)
);
create index products_category_idx on products (category_id);
create index products_name_trgm_idx on products using gin (name gin_trgm_ops);

create table product_versions (
  id                  uuid primary key default gen_random_uuid(),
  product_id          uuid not null references products(id) on delete restrict,
  version_label       text,                 -- 例：2025年リニューアル
  ingredient_text     text not null,        -- 全成分の原文（加工しない）
  capacity_value      numeric(8,2),
  capacity_unit       capacity_unit,
  jan_code            text,
  valid_from          date,
  valid_to            date,
  is_current          boolean not null default false,
  source_id           uuid references sources(id) on delete restrict,
  verification_status verification_status not null default 'unverified',
  change_notes        text,
  created_at          timestamptz not null default now(),
  unique (product_id, id),                  -- 使用履歴からの複合外部キー用
  check (valid_to is null or valid_from is null or valid_to >= valid_from),
  check ((capacity_value is null) = (capacity_unit is null))
);
create unique index product_versions_one_current on product_versions (product_id) where is_current;

create table ingredients (
  id                    uuid primary key default gen_random_uuid(),
  display_name          text not null unique,  -- 日本語表示名称
  inci_name             text,
  category              text,                  -- 成分分類（保湿剤、界面活性剤など）
  function_description  text,                  -- 一般的な用途・役割
  description           text,                  -- 初心者向け説明
  detail_description    text,                  -- 詳細情報（第12章-14）
  status                publish_status not null default 'draft',
  verification_status   verification_status not null default 'unverified',
  checked_at            timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create unique index ingredients_inci_uidx on ingredients (lower(inci_name)) where inci_name is not null;
create index ingredients_name_trgm_idx on ingredients using gin (display_name gin_trgm_ops);

create table ingredient_aliases (
  id            uuid primary key default gen_random_uuid(),
  ingredient_id uuid not null references ingredients(id) on delete cascade,
  alias_name    text not null,
  alias_kind    text not null default 'variant',  -- former_name / inci_variant / common / variant
  created_at    timestamptz not null default now()
);
create unique index ingredient_aliases_name_uidx on ingredient_aliases (lower(alias_name));
create index ingredient_aliases_ingredient_idx on ingredient_aliases (ingredient_id);
create index ingredient_aliases_trgm_idx on ingredient_aliases using gin (alias_name gin_trgm_ops);

create table ingredient_sources (
  ingredient_id uuid not null references ingredients(id) on delete cascade,
  source_id     uuid not null references sources(id) on delete restrict,
  field         text not null default 'description',  -- どの説明の出典か
  primary key (ingredient_id, source_id, field)
);

create table product_version_ingredients (
  id                  uuid primary key default gen_random_uuid(),
  version_id          uuid not null references product_versions(id) on delete cascade,
  ingredient_id       uuid references ingredients(id) on delete restrict,  -- 未照合はNULL
  display_order       smallint not null check (display_order >= 1),
  source_text         text not null,     -- 原文中の表記そのまま
  verification_status verification_status not null default 'unverified',
  unique (version_id, display_order)
);
create index pvi_ingredient_idx on product_version_ingredients (ingredient_id, version_id);
create index pvi_needs_review_idx on product_version_ingredients (version_id)
  where ingredient_id is null or verification_status <> 'verified';

create table product_prices (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references products(id) on delete cascade,
  price_yen   integer not null check (price_yen >= 0),
  price_kind  text not null default 'list',   -- list（定価・希望小売価格）/ reference
  tax_included boolean not null default true,
  source_id   uuid references sources(id) on delete restrict,
  observed_at timestamptz not null default now()
);
create index product_prices_latest_idx on product_prices (product_id, observed_at desc);

create table affiliate_links (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references products(id) on delete cascade,
  network      affiliate_network not null,
  shop_name    text not null,
  url          text not null,
  is_active    boolean not null default true,
  checked_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (product_id, network, shop_name)
);
create index affiliate_links_active_idx on affiliate_links (product_id) where is_active;

create table experience_axes (
  id          smallint primary key,
  category_id smallint references categories(id) on delete restrict,  -- NULL = 全カテゴリ共通
  code        text not null,     -- moisture / absorption / non_sticky / scent / spread / ease
  label       text not null,
  sort_order  smallint not null default 0,
  is_active   boolean not null default true,
  unique (category_id, code)
);

-- ===== 管理 =====
create table admin_members (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'editor' check (role in ('owner', 'editor')),
  created_at timestamptz not null default now()
);

create table change_logs (
  id          bigint generated always as identity primary key,
  table_name  text not null,
  record_id   uuid not null,
  action      text not null check (action in ('insert', 'update', 'delete')),
  changed_by  uuid references auth.users(id) on delete set null,
  changed_at  timestamptz not null default now(),
  before_data jsonb,
  after_data  jsonb
);
create index change_logs_record_idx on change_logs (table_name, record_id, changed_at desc);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_members where user_id = auth.uid());
$$;

-- ===== 個人データ =====
create table profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  skin_type    skin_type,          -- 長期の自己認識としての肌質
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table user_custom_products (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  brand_name        text,
  product_name      text not null,
  category_id       smallint references categories(id) on delete restrict,
  ingredient_text   text,
  linked_product_id uuid references products(id) on delete set null,  -- 後で公開DBに登録されたら
  created_at        timestamptz not null default now(),
  unique (id, user_id)
);
create index user_custom_products_user_idx on user_custom_products (user_id);

create table user_product_history (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  product_id        uuid references products(id) on delete restrict,
  version_id        uuid,
  custom_product_id uuid,
  purchased_at      date,
  started_at        date not null,
  ended_at          date,
  status            usage_status not null default 'using',
  usage_frequency   usage_frequency,
  usage_frequency_note text,
  usage_amount      text,
  usage_timing      usage_timing,
  usage_method      text,
  overall_rating    smallint check (overall_rating between 1 and 5),
  is_favorite       boolean not null default false,
  memo              text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (id, user_id),
  foreign key (product_id, version_id) references product_versions (product_id, id) on delete restrict,
  foreign key (custom_product_id, user_id) references user_custom_products (id, user_id) on delete cascade,
  check ((product_id is not null) <> (custom_product_id is not null)),
  check (version_id is null or product_id is not null),
  check (ended_at is null or ended_at >= started_at),
  check (status = 'using' or ended_at is not null)
);
create index uph_user_started_idx on user_product_history (user_id, started_at desc);
create index uph_product_idx on user_product_history (product_id);

create table skin_condition_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  history_id  uuid,                         -- 任意。使用開始・終了時の評価だけひもづける
  kind        skin_log_kind not null default 'daily',
  recorded_at timestamptz not null default now(),
  recorded_on date not null default current_date,
  dryness     smallint check (dryness   between 1 and 5),
  oiliness    smallint check (oiliness  between 1 and 5),
  pores       smallint check (pores     between 1 and 5),
  irritation  smallint check (irritation between 1 and 5),
  redness     smallint check (redness   between 1 and 5),
  roughness   smallint check (roughness between 1 and 5),
  skin_type   skin_type,
  memo        text,
  created_at  timestamptz not null default now(),
  unique (id, user_id),
  foreign key (history_id, user_id) references user_product_history (id, user_id) on delete cascade,
  check (kind = 'daily' or history_id is not null)
);
create index scl_user_date_idx on skin_condition_logs (user_id, recorded_on desc);
create unique index scl_one_start_end on skin_condition_logs (history_id, kind) where kind in ('start', 'end');
create unique index scl_one_daily_per_day on skin_condition_logs (user_id, recorded_on) where kind = 'daily';

create table product_experience_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  history_id    uuid not null,
  recorded_at   timestamptz not null default now(),
  texture_note  text,
  change_note   text,               -- 本人が感じた変化・気になった点
  memo          text,
  created_at    timestamptz not null default now(),
  unique (id, user_id),
  foreign key (history_id, user_id) references user_product_history (id, user_id) on delete cascade
);
create index pel_history_idx on product_experience_logs (history_id, recorded_at desc);
create index pel_user_idx on product_experience_logs (user_id);

create table experience_scores (
  experience_id uuid not null references product_experience_logs(id) on delete cascade,
  axis_id       smallint not null references experience_axes(id) on delete restrict,
  score         smallint not null check (score between 1 and 5),
  primary key (experience_id, axis_id)
);

create table product_reviews (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references auth.users(id) on delete cascade,
  history_id           uuid not null unique,
  repurchase_intention repurchase_intent,
  ending_reason        ending_reason,
  ending_reason_note   text,
  change_note          text,
  review_text          text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  foreign key (history_id, user_id) references user_product_history (id, user_id) on delete cascade
);
create index product_reviews_user_idx on product_reviews (user_id);

create table user_photos (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  history_id    uuid,
  skin_log_id   uuid,
  experience_id uuid,
  storage_path  text not null unique,  -- user-photos バケット内のパス {user_id}/{id}.jpg
  byte_size     integer check (byte_size between 1 and 5242880),
  taken_at      timestamptz,
  created_at    timestamptz not null default now(),
  foreign key (history_id, user_id)    references user_product_history (id, user_id) on delete cascade,
  foreign key (skin_log_id, user_id)   references skin_condition_logs (id, user_id) on delete cascade,
  foreign key (experience_id, user_id) references product_experience_logs (id, user_id) on delete cascade
);
create index user_photos_user_idx on user_photos (user_id, created_at desc);

create table user_tags (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now(),
  unique (user_id, name),
  unique (id, user_id)
);

create table history_tags (
  history_id uuid not null,
  tag_id     uuid not null,
  user_id    uuid not null references auth.users(id) on delete cascade,
  primary key (history_id, tag_id),
  foreign key (history_id, user_id) references user_product_history (id, user_id) on delete cascade,
  foreign key (tag_id, user_id)     references user_tags (id, user_id) on delete cascade
);
create index history_tags_user_idx on history_tags (user_id);

create table user_favorite_products (
  user_id    uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table user_favorite_ingredients (
  user_id       uuid not null references auth.users(id) on delete cascade,
  ingredient_id uuid not null references ingredients(id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (user_id, ingredient_id)
);

-- updated_at トリガー
create trigger trg_brands_updated   before update on brands   for each row execute function set_updated_at();
create trigger trg_products_updated before update on products for each row execute function set_updated_at();
create trigger trg_ingredients_updated before update on ingredients for each row execute function set_updated_at();
create trigger trg_affiliate_updated before update on affiliate_links for each row execute function set_updated_at();
create trigger trg_profiles_updated before update on profiles for each row execute function set_updated_at();
create trigger trg_uph_updated      before update on user_product_history for each row execute function set_updated_at();
create trigger trg_reviews_updated  before update on product_reviews for each row execute function set_updated_at();

-- ===== PR表記の判定ビュー =====
create view v_product_disclosure with (security_invoker = true) as
select p.id as product_id,
       exists (select 1 from affiliate_links a where a.product_id = p.id and a.is_active) as needs_pr_label
from products p;

-- ===== RLS：公開データ（誰でも読める・管理者だけ書ける） =====
alter table sources                     enable row level security;
alter table brands                      enable row level security;
alter table categories                  enable row level security;
alter table products                    enable row level security;
alter table product_versions            enable row level security;
alter table product_version_ingredients enable row level security;
alter table product_prices              enable row level security;
alter table ingredients                 enable row level security;
alter table ingredient_aliases          enable row level security;
alter table ingredient_sources          enable row level security;
alter table affiliate_links             enable row level security;
alter table experience_axes             enable row level security;
alter table admin_members               enable row level security;
alter table change_logs                 enable row level security;

create policy public_read on brands      for select to anon, authenticated using (status = 'published' or is_admin());
create policy public_read on products    for select to anon, authenticated using (status = 'published' or is_admin());
create policy public_read on ingredients for select to anon, authenticated using (status = 'published' or is_admin());
create policy public_read on product_versions for select to anon, authenticated
  using (exists (select 1 from products p where p.id = product_id and (p.status = 'published' or is_admin())));
create policy public_read on product_version_ingredients for select to anon, authenticated
  using (exists (select 1 from product_versions v join products p on p.id = v.product_id
                 where v.id = version_id and (p.status = 'published' or is_admin())));
create policy public_read on product_prices for select to anon, authenticated
  using (exists (select 1 from products p where p.id = product_id and (p.status = 'published' or is_admin())));
create policy public_read on sources             for select to anon, authenticated using (true);
create policy public_read on categories          for select to anon, authenticated using (true);
create policy public_read on ingredient_aliases  for select to anon, authenticated using (true);
create policy public_read on ingredient_sources  for select to anon, authenticated using (true);
create policy public_read on affiliate_links for select to anon, authenticated
  using (is_admin() or (is_active and exists (select 1 from products p where p.id = product_id and p.status = 'published')));
create policy public_read on experience_axes     for select to anon, authenticated using (true);

-- 管理者の書き込み（Pythonの取込処理は service_role キーでRLSを通らずに書く）
do $$
declare t text;
begin
  foreach t in array array['sources','brands','categories','products','product_versions',
    'product_version_ingredients','product_prices','ingredients','ingredient_aliases',
    'ingredient_sources','affiliate_links','experience_axes'] loop
    execute format('create policy admin_write on %I for all to authenticated using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;
create policy admin_read on change_logs   for select to authenticated using (is_admin());
create policy self_read  on admin_members for select to authenticated using (user_id = (select auth.uid()));

-- ===== RLS：個人データ（本人だけ） =====
do $$
declare t text;
begin
  foreach t in array array['user_custom_products','user_product_history','skin_condition_logs',
    'product_experience_logs','product_reviews','user_photos','user_tags','history_tags',
    'user_favorite_products','user_favorite_ingredients'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy owner_all on %I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

alter table profiles enable row level security;
create policy owner_all on profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

alter table experience_scores enable row level security;
create policy owner_all on experience_scores for all to authenticated
  using (exists (select 1 from product_experience_logs e where e.id = experience_id and e.user_id = (select auth.uid())))
  with check (exists (select 1 from product_experience_logs e where e.id = experience_id and e.user_id = (select auth.uid())));

-- ===== Storage：写真はユーザーごとのフォルダだけ =====
-- バケット user-photos は private で作成し、表示は署名付きURLで行う
create policy photos_owner_select on storage.objects for select to authenticated
  using (bucket_id = 'user-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy photos_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'user-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy photos_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'user-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
