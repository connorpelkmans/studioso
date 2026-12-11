-- Signature Sets for companions (98-comp-sets.js, sold in the wardrobe's Sets tab by 98-companion.js): a hat, eyewear, neckwear
-- and often a chest piece made to go together. Every set comes free with Studyboard Pro; without Pro, a set is kept for good for
-- 100 Studyboard Bucks (kind 'aset', item_id the set's id, e.g. 'storm'). Sets are never sold for the earned Studyboard Credits.
-- Run after supabase-credits.sql (and supabase-credits-bundle.sql, which also sets these checks). Safe to run again.
alter table public.studyboard_credit_item_prices drop constraint if exists studyboard_credit_item_prices_kind_check;
alter table public.studyboard_credit_item_prices add constraint studyboard_credit_item_prices_kind_check check (kind in ('skin', 'sticker', 'card', 'pin', 'note', 'cm', 'aset'));
alter table public.studyboard_owned_items drop constraint if exists studyboard_owned_items_kind_check;
alter table public.studyboard_owned_items add constraint studyboard_owned_items_kind_check check (kind in ('skin', 'sticker', 'card', 'pin', 'note', 'cm', 'acc', 'aset'));
insert into public.studyboard_credit_item_prices (kind, credits) values ('aset', 100) on conflict (kind) do nothing;
