-- 第2段階：肌ログ（MY SKIN LOG）
-- ・同意の記録、1日の肌の記録と「その日使ったもの」のひもづけ、使用感の評価軸
-- ・複数の表へまとめて書く処理は関数にして、1回の呼び出しで全部入るか全部入らないかにする
-- ・関数はすべて呼び出した本人の権限で動く（security invoker）。RLS で本人の行しか読めず書けない
--   （アカウント削除の delete_my_account だけは auth.users を消すため security definer）

-- ===== 同意の記録 =====
-- 同意した文面の版（version）ごとに1行。取り消しや文面の改定は新しい行で表す（上書きしない）
create table user_consents (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  consent_kind text not null check (consent_kind in ('terms_privacy', 'sensitive_info', 'age_16_plus')),
  version      text not null,
  agreed_at    timestamptz not null default now(),
  unique (user_id, consent_kind, version)
);

alter table user_consents enable row level security;
create policy owner_select on user_consents for select to authenticated
  using (user_id = (select auth.uid()));
create policy owner_insert on user_consents for insert to authenticated
  with check (user_id = (select auth.uid()));
-- 更新・削除のポリシーは作らない（記録は残す。アカウント削除のときは auth.users の削除で一緒に消える）

-- ===== 1日の記録で「使ったもの」 =====
-- 肌の記録は商品に必須でひもづけない。その日に使った商品（使用履歴）を0個以上つなぐ
create table skin_log_usages (
  skin_log_id uuid not null,
  history_id  uuid not null,
  user_id     uuid not null references auth.users(id) on delete cascade,
  primary key (skin_log_id, history_id),
  foreign key (skin_log_id, user_id) references skin_condition_logs (id, user_id) on delete cascade,
  foreign key (history_id, user_id)  references user_product_history (id, user_id) on delete cascade
);
create index skin_log_usages_history_idx on skin_log_usages (history_id);
create index skin_log_usages_user_idx on skin_log_usages (user_id);

alter table skin_log_usages enable row level security;
create policy owner_all on skin_log_usages for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ===== 使用感の評価軸（全カテゴリ共通の6つ） =====
-- 1〜5で、数値が高いほど本人の評価が高い。カテゴリ別の軸は category_id を入れて後から足せる
insert into experience_axes (id, category_id, code, label, sort_order) values
  (1, null, 'moisture',   '保湿感',         1),
  (2, null, 'absorption', 'なじみやすさ',   2),
  (3, null, 'non_sticky', 'べたつきにくさ', 3),
  (4, null, 'scent',      '香り',           4),
  (5, null, 'spread',     '伸び',           5),
  (6, null, 'ease',       '使いやすさ',     6)
on conflict (id) do nothing;

-- ===== 共通：肌の6項目を jsonb から取り出す =====
-- 値は 1〜5 の整数か null（未評価）。それ以外は表の check 制約でエラーになる
create or replace function _skin_score(p jsonb, key text) returns smallint
language sql immutable as $$
  select case when p ? key and jsonb_typeof(p -> key) = 'number' then (p ->> key)::smallint end;
$$;

create or replace function _require_uid() returns uuid
language plpgsql stable as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'ログインが必要です' using errcode = '42501';
  end if;
  return uid;
end $$;

-- ===== 1日の肌の記録を保存（同じ日はまるごと上書き） =====
-- p_scores: {"dryness":2,"oiliness":null,...}  p_history_ids: その日に使った使用履歴
create or replace function save_daily_skin_log(
  p_date        date,
  p_scores      jsonb,
  p_memo        text default null,
  p_history_ids uuid[] default '{}'
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  uid    uuid := _require_uid();
  log_id uuid;
begin
  if p_date is null then
    raise exception '日付がありません' using errcode = '22023';
  end if;

  insert into skin_condition_logs as l
    (user_id, kind, recorded_on, recorded_at, dryness, oiliness, pores, irritation, redness, roughness, memo)
  values
    (uid, 'daily', p_date, now(),
     _skin_score(p_scores, 'dryness'), _skin_score(p_scores, 'oiliness'), _skin_score(p_scores, 'pores'),
     _skin_score(p_scores, 'irritation'), _skin_score(p_scores, 'redness'), _skin_score(p_scores, 'roughness'),
     nullif(btrim(p_memo), ''))
  on conflict (user_id, recorded_on) where kind = 'daily' do update set
    recorded_at = now(),
    dryness = excluded.dryness, oiliness = excluded.oiliness, pores = excluded.pores,
    irritation = excluded.irritation, redness = excluded.redness, roughness = excluded.roughness,
    memo = excluded.memo
  returning l.id into log_id;

  delete from skin_log_usages where skin_log_id = log_id;
  insert into skin_log_usages (skin_log_id, history_id, user_id)
  select distinct log_id, h, uid from unnest(coalesce(p_history_ids, '{}')) as h;

  return log_id;
end $$;

-- ===== 使用商品の登録（使用履歴＋使用開始時の肌） =====
-- p: {
--   "product_id": uuid | null,
--   "custom": {"brand_name","product_name","category_id","ingredient_text"} | null,   ← 公開DBにない商品
--   "started_at","purchased_at","usage_timing","usage_frequency","usage_frequency_note",
--   "usage_amount","usage_method","memo",
--   "start_scores": {"dryness":..}, "skin_type": "dry" | ...
-- }
create or replace function create_product_history(p jsonb) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  uid        uuid := _require_uid();
  pid        uuid := nullif(p ->> 'product_id', '')::uuid;
  vid        uuid;
  custom_id  uuid;
  hist_id    uuid;
  started    date := (p ->> 'started_at')::date;
  scores     jsonb := coalesce(p -> 'start_scores', '{}'::jsonb);
  stype      skin_type := nullif(p ->> 'skin_type', '')::skin_type;
begin
  if started is null then
    raise exception '使用開始日がありません' using errcode = '22023';
  end if;

  if pid is not null then
    -- 公開中の商品だけ選べる（RLS で公開中でない商品は見えない）
    if not exists (select 1 from products where id = pid) then
      raise exception '商品が見つかりません' using errcode = '22023';
    end if;
    select v.id into vid from product_versions v where v.product_id = pid and v.is_current;
  else
    if coalesce(btrim(p -> 'custom' ->> 'product_name'), '') = '' then
      raise exception '商品名がありません' using errcode = '22023';
    end if;
    insert into user_custom_products (user_id, brand_name, product_name, category_id, ingredient_text)
    values (uid,
            nullif(btrim(p -> 'custom' ->> 'brand_name'), ''),
            btrim(p -> 'custom' ->> 'product_name'),
            nullif(p -> 'custom' ->> 'category_id', '')::smallint,
            nullif(btrim(p -> 'custom' ->> 'ingredient_text'), ''))
    returning id into custom_id;
  end if;

  insert into user_product_history
    (user_id, product_id, version_id, custom_product_id, purchased_at, started_at, status,
     usage_frequency, usage_frequency_note, usage_amount, usage_timing, usage_method, memo)
  values
    (uid, pid, vid, custom_id, nullif(p ->> 'purchased_at', '')::date, started, 'using',
     nullif(p ->> 'usage_frequency', '')::usage_frequency,
     nullif(btrim(p ->> 'usage_frequency_note'), ''),
     nullif(btrim(p ->> 'usage_amount'), ''),
     nullif(p ->> 'usage_timing', '')::usage_timing,
     nullif(btrim(p ->> 'usage_method'), ''),
     nullif(btrim(p ->> 'memo'), ''))
  returning id into hist_id;

  -- 使用開始時の肌（どれか1項目でも入っていれば記録する）
  if exists (select 1 from jsonb_each(scores) where jsonb_typeof(value) = 'number') or stype is not null then
    insert into skin_condition_logs
      (user_id, history_id, kind, recorded_on, dryness, oiliness, pores, irritation, redness, roughness, skin_type)
    values
      (uid, hist_id, 'start', started,
       _skin_score(scores, 'dryness'), _skin_score(scores, 'oiliness'), _skin_score(scores, 'pores'),
       _skin_score(scores, 'irritation'), _skin_score(scores, 'redness'), _skin_score(scores, 'roughness'),
       stype);
  end if;

  if stype is not null then
    insert into profiles (id, skin_type) values (uid, stype)
    on conflict (id) do update set skin_type = excluded.skin_type;
  end if;

  return hist_id;
end $$;

-- ===== 使用の終了・中止と振り返り =====
-- p: {"status":"ended"|"stopped","ended_at","overall_rating","end_scores":{..},
--     "repurchase_intention","ending_reason","ending_reason_note","change_note","review_text"}
create or replace function end_product_history(p_history_id uuid, p jsonb) returns void
language plpgsql security invoker set search_path = public as $$
declare
  uid     uuid := _require_uid();
  ended   date := (p ->> 'ended_at')::date;
  st      usage_status := coalesce(nullif(p ->> 'status', ''), 'ended')::usage_status;
  scores  jsonb := coalesce(p -> 'end_scores', '{}'::jsonb);
begin
  if st = 'using' or ended is null then
    raise exception '終了日と終了の種類が必要です' using errcode = '22023';
  end if;
  if exists (select 1 from user_product_history where id = p_history_id and user_id = uid and started_at > ended) then
    raise exception '終了日は使用開始日と同じか、それより後の日付にしてください' using errcode = '22023';
  end if;

  update user_product_history
     set status = st,
         ended_at = ended,
         overall_rating = nullif(p ->> 'overall_rating', '')::smallint
   where id = p_history_id and user_id = uid;
  if not found then
    raise exception '使用履歴が見つかりません' using errcode = '22023';
  end if;

  if exists (select 1 from jsonb_each(scores) where jsonb_typeof(value) = 'number') then
    insert into skin_condition_logs
      (user_id, history_id, kind, recorded_on, dryness, oiliness, pores, irritation, redness, roughness)
    values
      (uid, p_history_id, 'end', ended,
       _skin_score(scores, 'dryness'), _skin_score(scores, 'oiliness'), _skin_score(scores, 'pores'),
       _skin_score(scores, 'irritation'), _skin_score(scores, 'redness'), _skin_score(scores, 'roughness'))
    on conflict (history_id, kind) where kind in ('start', 'end') do update set
      recorded_on = excluded.recorded_on, recorded_at = now(),
      dryness = excluded.dryness, oiliness = excluded.oiliness, pores = excluded.pores,
      irritation = excluded.irritation, redness = excluded.redness, roughness = excluded.roughness;
  end if;

  insert into product_reviews
    (user_id, history_id, repurchase_intention, ending_reason, ending_reason_note, change_note, review_text)
  values
    (uid, p_history_id,
     nullif(p ->> 'repurchase_intention', '')::repurchase_intent,
     nullif(p ->> 'ending_reason', '')::ending_reason,
     nullif(btrim(p ->> 'ending_reason_note'), ''),
     nullif(btrim(p ->> 'change_note'), ''),
     nullif(btrim(p ->> 'review_text'), ''))
  on conflict (history_id) do update set
    repurchase_intention = excluded.repurchase_intention,
    ending_reason = excluded.ending_reason,
    ending_reason_note = excluded.ending_reason_note,
    change_note = excluded.change_note,
    review_text = excluded.review_text;
end $$;

-- ===== 使用感の記録 =====
-- p_scores: {"1":4,"2":5,...}（キーは experience_axes.id。未評価の軸は入れない）
create or replace function save_experience_log(
  p_history_id   uuid,
  p_scores       jsonb,
  p_texture_note text default null,
  p_change_note  text default null,
  p_memo         text default null
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  uid    uuid := _require_uid();
  exp_id uuid;
begin
  insert into product_experience_logs (user_id, history_id, texture_note, change_note, memo)
  values (uid, p_history_id,
          nullif(btrim(p_texture_note), ''), nullif(btrim(p_change_note), ''), nullif(btrim(p_memo), ''))
  returning id into exp_id;

  insert into experience_scores (experience_id, axis_id, score)
  select exp_id, k::smallint, (v #>> '{}')::smallint
  from jsonb_each(coalesce(p_scores, '{}'::jsonb)) as e(k, v)
  where jsonb_typeof(v) = 'number';

  return exp_id;
end $$;

-- ===== よく使っている成分（MY PAGE） =====
-- 本人が登録した公開DBの商品（使用時の版、なければ現行版）に配合されていた成分を、商品数の多い順に（水は除く）
create or replace function my_frequent_ingredients(max_rows int default 5)
returns table (ingredient_id uuid, display_name text, product_count int, total_products int)
language sql stable security invoker set search_path = public as $$
  with my_products as (
    select distinct h.product_id,
           coalesce(h.version_id, (select v.id from product_versions v where v.product_id = h.product_id and v.is_current)) as version_id
    from user_product_history h
    where h.user_id = auth.uid() and h.product_id is not null
  ),
  total as (select count(distinct product_id)::int as n from my_products)
  select i.id, i.display_name, count(distinct mp.product_id)::int, (select n from total)
  from my_products mp
  join product_version_ingredients pvi on pvi.version_id = mp.version_id
  join ingredients i on i.id = pvi.ingredient_id
  where i.display_name <> '水'   -- ほぼすべての商品に入っていて、振り返りの役に立たないので除く
  group by i.id, i.display_name
  order by count(distinct mp.product_id) desc, min(pvi.display_order), i.display_name
  limit greatest(1, least(coalesce(max_rows, 5), 50));
$$;

-- ===== アカウント削除（全削除の方針。匿名化はしない） =====
-- auth.users を消すと、個人データの表は外部キーの on delete cascade ですべて消える
create or replace function delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'ログインが必要です' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
end $$;

-- 呼べるのはログイン中のユーザーだけ
do $$
declare f text;
begin
  foreach f in array array[
    'save_daily_skin_log(date, jsonb, text, uuid[])',
    'create_product_history(jsonb)',
    'end_product_history(uuid, jsonb)',
    'save_experience_log(uuid, jsonb, text, text, text)',
    'my_frequent_ingredients(int)',
    'delete_my_account()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
revoke all on function _skin_score(jsonb, text) from anon;
revoke all on function _require_uid() from anon;
