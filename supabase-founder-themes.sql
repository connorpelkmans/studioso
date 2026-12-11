/* Founder and Early Supporter themes (PRO-PLANS-GUIDE.md, "Founders and Early Supporters")
   City of Gold is for Studyboard's Founders (the first 10 on a Yearly plan). Dragon's Peak and Atlantis are for every Founder
   and Early Supporter (the first 100 Pro members). Each has its member's number in its scene. They are never sold and are not
   part of Pro: no credits, no gifts, no previews, no free weeks.
   Run after supabase-plans.sql (which makes studyboard_early_supporters and plans_early_kind) and supabase-credits.sql.
   Safe to run again. */

-- Who a theme is for: 'founder', 'early', or null for any other theme
create or replace function public.studyboard_exclusive_kind(p_theme text) returns text
language sql immutable set search_path = '' as $$
  select case p_theme when 'cityofgold' then 'founder' when 'dragonpeak' then 'early' when 'atlantis' then 'early' end
$$;

-- May this account have this theme? (the theme-pack function asks, with the service role)
create or replace function public.studyboard_exclusive_ok(p_uid uuid, p_theme text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select case public.studyboard_exclusive_kind(p_theme)
    when 'founder' then coalesce(public.plans_early_kind(p_uid) = 'founder', false)
    when 'early' then public.plans_early_kind(p_uid) is not null
    else false end
    -- or an honorary member (studyboard_early_honor in supabase-plans.sql): every one of them, without a place
    or (public.studyboard_exclusive_kind(p_theme) is not null and exists (select 1 from public.studyboard_early_honorary h where h.user_id = p_uid))
$$;

-- Never bought or given: a Founder or Early Supporter theme, or one of their wardrobe pieces (cg-, dp-, at-), can't be put in
-- anyone's owned items, whichever way it comes (studyboard_buy_item, studyboard_buy_bundle, studyboard_give_item or by hand)
create or replace function public.studyboard_exclusive_block() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.kind = 'skin' and public.studyboard_exclusive_kind(new.item_id) is not null)
     or (new.kind = 'acc' and new.item_id ~ '^(cg|dp|at)-') then
    raise exception 'SB_EXCLUSIVE: % is only for Studyboard''s Founders and Early Supporters, and can''t be bought or given', new.item_id;
  end if;
  return new;
end $$;
drop trigger if exists studyboard_exclusive_block on public.studyboard_owned_items;
create trigger studyboard_exclusive_block before insert or update on public.studyboard_owned_items
  for each row execute function public.studyboard_exclusive_block();
-- (anything already there from before this ran is taken out)
delete from public.studyboard_owned_items where (kind = 'skin' and public.studyboard_exclusive_kind(item_id) is not null) or (kind = 'acc' and item_id ~ '^(cg|dp|at)-');

revoke all on function public.studyboard_exclusive_ok(uuid, text) from public, anon, authenticated;
grant execute on function public.studyboard_exclusive_ok(uuid, text) to service_role;
revoke all on function public.studyboard_exclusive_block() from public, anon, authenticated;

/* Self-test: select public.studyboard_exclusive_selftest();   (changes nothing) */
create or replace function public.studyboard_exclusive_selftest() returns text
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare blocked boolean := false;
begin
  if public.studyboard_exclusive_kind('cityofgold') is distinct from 'founder' then return 'FAIL: cityofgold should be for founders'; end if;
  if public.studyboard_exclusive_kind('dragonpeak') is distinct from 'early' or public.studyboard_exclusive_kind('atlantis') is distinct from 'early' then return 'FAIL: dragonpeak and atlantis should be for early supporters'; end if;
  if public.studyboard_exclusive_kind('japan') is not null then return 'FAIL: other themes are not exclusive'; end if;
  if public.studyboard_exclusive_ok(gen_random_uuid(), 'cityofgold') or public.studyboard_exclusive_ok(gen_random_uuid(), 'atlantis') then return 'FAIL: someone who is not a member got a member theme'; end if;
  begin
    insert into public.studyboard_owned_items (user_id, kind, item_id, credits, source) values ((select id from auth.users limit 1), 'skin', 'cityofgold', 0, 'gift');
  exception when others then blocked := sqlerrm like 'SB_EXCLUSIVE%' or sqlerrm like '%violates foreign key%' or sqlerrm like '%null value%';
  end;
  if not blocked then raise exception 'FAIL: a Founder theme could be given'; end if;
  return 'ok';
end $$;
revoke all on function public.studyboard_exclusive_selftest() from public, anon, authenticated;
