-- Fails while any row has source = 'popup'; decide what those rows should become before running it.
begin;
alter table public.newsletter_subscribers
  drop constraint newsletter_subscribers_source_check,
  add constraint newsletter_subscribers_source_check check (source in ('home', 'footer'));
commit;
