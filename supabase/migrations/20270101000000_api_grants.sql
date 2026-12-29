-- Data API（PostgREST）からの表の権限を明示する。
--
-- Supabase は 2026年5月30日以降に作られたプロジェクト（既存のプロジェクトも 2026年10月30日から）で、
-- public の新しい表に anon / authenticated / service_role の権限を自動で付けなくなった。
-- 権限がないと、公開DBの読み取り関数（呼び出した人の権限で動く）も肌ログも「permission denied」で止まる。
-- そのため、ここで必要な権限を付ける。どの行が見えるか・書けるかは、これまでどおり各表の RLS が決める
-- （このファイルの時点で public のすべての表に RLS がかかっている）。
--
-- ・anon（ログインしていない人）：読み取りだけ。RLS で公開中のデータだけが返る
-- ・authenticated（ログイン中の人）：読み取りと書き込み。RLS で本人の行だけ（公開データは読み取りだけ）
-- ・service_role：管理用（このアプリの画面では使わない）
--
-- これから表を足すときは、同じマイグレーションの中で RLS・ポリシーと一緒に grant を書くこと。

grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

grant usage, select on all sequences in schema public to anon, authenticated;
grant all on all sequences in schema public to service_role;

-- 念のため：RLS がかかっていない表が public にあれば、ここで止める（うっかり全公開を防ぐ）
do $$
declare
  missing text;
begin
  select string_agg(c.relname, ', ')
    into missing
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity;
  if missing is not null then
    raise exception 'RLS がかかっていない表があります: %', missing;
  end if;
end;
$$;
