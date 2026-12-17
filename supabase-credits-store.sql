-- Studyboard Bucks bought with in-app purchase in the App Store app (outside the United States; in the US App Store and on the
-- web they're bought with Stripe). Each pack is a consumable App Store product named 'studyboard_' || pack_id
-- (studyboard_credits_100, _300, _600, _1300), sold through RevenueCat. RevenueCat tells billing-webhook, which calls
-- studyboard_credits_store_order once per App Store transaction. The order is kept in studyboard_credit_orders under
-- 'store:<transaction id>' (as checkout_session and payment_intent), so an Apple refund takes the Bucks back through the same
-- studyboard_credits_reverse a Stripe refund uses. Run after supabase-credits.sql. Safe to run again.
create or replace function public.studyboard_credits_store_order(p jsonb) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare k record; uid uuid; txn text := p ->> 'txn'; ref text;
begin
  perform public.credits_owner_only();
  if txn is null or txn !~ '^[A-Za-z0-9._:-]{1,100}$' then return 'bad transaction'; end if;
  ref := 'store:' || txn;
  if exists (select 1 from public.studyboard_credit_orders o where o.checkout_session = ref) then return 'duplicate'; end if;
  begin uid := (p ->> 'uid')::uuid; exception when others then return 'bad uid'; end;
  if uid is null or not exists (select 1 from auth.users u where u.id = uid) then return 'no such user'; end if;
  -- the pack the App Store product stands for (the store has already been paid: an inactive pack still gets its Bucks)
  select * into k from public.studyboard_credit_packs c where c.pack_id = p ->> 'pack';
  if not found then return 'unknown pack'; end if;
  insert into public.studyboard_credit_orders (checkout_session, user_id, pack_id, credits, payment_intent, amount_cents, currency)
  values (ref, uid, k.pack_id, k.credits, ref, nullif(p ->> 'amount', '')::integer, nullif(p ->> 'currency', ''))
  on conflict (checkout_session) do nothing;
  if not found then return 'duplicate'; end if;
  perform public.credits_move(uid, k.credits, 'bought ' || k.pack_id || ' (' || coalesce(nullif(p ->> 'store', ''), 'store') || ')', 'order:' || ref);
  return 'granted';
end $$;
revoke all on function public.studyboard_credits_store_order(jsonb) from public, anon, authenticated;
grant execute on function public.studyboard_credits_store_order(jsonb) to service_role;
