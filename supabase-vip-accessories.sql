-- The Gifted Set: companion accessories only the people you give them to can see or wear. Safe to run again.
-- Needs supabase-credits.sql (studyboard_owned_items) and supabase-bucks-grant.sql (bucks_editor_only) first.
--
-- The pieces (ids):
--   earmuffs     Fluffy Earmuffs        headband     Bow Headband          dupatta    Bridal Dupatta (veil, matha patti and tikka)
--   bandanahead  Bandana               durag        Satin Durag           glitterlocks  Glitter Locks (long hair, any companion)
--   medusa       Medusa Locks          mustache     Handlebar Mustache    beard      Full Beard
--
--   select public.studyboard_give_accessory('friend@example.com', 'glitterlocks');   -- give one piece
--   select public.studyboard_give_accessory('friend@example.com', 'all');            -- give the whole set
--   select public.studyboard_take_accessory('friend@example.com', 'medusa');         -- take one back ('all' takes the set)
--   select * from public.studyboard_accessories_of('friend@example.com');            -- which pieces they have
--
-- The app shows a piece only when this table says the signed-in account owns it (studyboard_credits_me returns it as
-- ["acc", id]); everyone else never sees it in the Wardrobe, and the companion's AI never names it to them. Nothing sells
-- these: they have no row in studyboard_credit_item_prices, so studyboard_buy_item refuses them.
-- Who can run these: only you, in the SQL Editor (the same locks as studyboard_grant_bucks: no EXECUTE for anon, authenticated
-- or service_role, and any request through the API is refused inside, even with a service-role key).

-- owned items may now be accessories (kind 'acc'); prices stay as they were, so none can be bought
alter table public.studyboard_owned_items drop constraint if exists studyboard_owned_items_kind_check;
alter table public.studyboard_owned_items add constraint studyboard_owned_items_kind_check check (kind in ('skin', 'sticker', 'card', 'pin', 'note', 'cm', 'acc', 'aset'));

create or replace function public.studyboard_gifted_set() returns text[]
language sql immutable set search_path = '' as $$
  select array['earmuffs', 'headband', 'dupatta', 'bandanahead', 'durag', 'glitterlocks', 'medusa', 'mustache', 'beard']
$$;

create or replace function public.studyboard_give_accessory(p_email text, p_item text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid; ids text[]; it text; n integer := 0;
begin
  perform public.bucks_editor_only();
  select u.id into uid from auth.users u where lower(u.email) = lower(trim(coalesce(p_email, '')));
  if not found then return 'No account has that email'; end if;
  ids := case when lower(trim(coalesce(p_item, ''))) = 'all' then public.studyboard_gifted_set() else array[lower(trim(coalesce(p_item, '')))] end;
  foreach it in array ids loop
    if not it = any(public.studyboard_gifted_set()) then
      return 'Not a gifted piece: ' || it || '. Use one of ' || array_to_string(public.studyboard_gifted_set(), ', ') || ', or all';
    end if;
    insert into public.studyboard_owned_items (user_id, kind, item_id, credits, source) values (uid, 'acc', it, 0, 'gift') on conflict do nothing;
    if found then n := n + 1; end if;
  end loop;
  return trim(p_email) || ' now has ' || array_to_string(ids, ', ') || case when n < array_length(ids, 1) then ' (' || (array_length(ids, 1) - n) || ' already theirs)' else '' end;
end $$;

create or replace function public.studyboard_take_accessory(p_email text, p_item text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid; ids text[]; n integer;
begin
  perform public.bucks_editor_only();
  select u.id into uid from auth.users u where lower(u.email) = lower(trim(coalesce(p_email, '')));
  if not found then return 'No account has that email'; end if;
  ids := case when lower(trim(coalesce(p_item, ''))) = 'all' then public.studyboard_gifted_set() else array[lower(trim(coalesce(p_item, '')))] end;
  if exists (select 1 from unnest(ids) x where not x = any(public.studyboard_gifted_set())) then
    return 'Not a gifted piece. Use one of ' || array_to_string(public.studyboard_gifted_set(), ', ') || ', or all';
  end if;
  delete from public.studyboard_owned_items o where o.user_id = uid and o.kind = 'acc' and o.item_id = any(ids);
  get diagnostics n = row_count;
  return 'Took ' || n || ' piece(s) from ' || trim(p_email);
end $$;

create or replace function public.studyboard_accessories_of(p_email text) returns table (item text, given_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid;
begin
  perform public.bucks_editor_only();
  select u.id into uid from auth.users u where lower(u.email) = lower(trim(coalesce(p_email, '')));
  if not found then raise exception 'No account has that email'; end if;
  return query select o.item_id, o.created_at from public.studyboard_owned_items o where o.user_id = uid and o.kind = 'acc' order by o.created_at;
end $$;

revoke all on function public.studyboard_gifted_set() from public, anon, authenticated, service_role;
revoke all on function public.studyboard_give_accessory(text, text) from public, anon, authenticated, service_role;
revoke all on function public.studyboard_take_accessory(text, text) from public, anon, authenticated, service_role;
revoke all on function public.studyboard_accessories_of(text) from public, anon, authenticated, service_role;
