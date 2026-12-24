-- Let the storefront's signup popup record its own source. Widens the check, so every existing row still passes.
begin;
alter table public.newsletter_subscribers
  drop constraint newsletter_subscribers_source_check,
  add constraint newsletter_subscribers_source_check check (source in ('home', 'footer', 'popup'));
commit;
