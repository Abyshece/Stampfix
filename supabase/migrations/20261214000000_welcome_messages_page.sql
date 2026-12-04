-- =====================================================================
-- Automatic shop messages: the old "Share & Promote" page is now
-- Business page › QR code.
--
--  1. seed_merchant_onboarding() (welcome series on sign-up) and
--     notify_merchant_approval() (the "You're approved" message) point to
--     the Business page. Everything else in them is unchanged.
--  2. Messages already in shops' inboxes get the same wording.
--
-- Safe to run more than once.
-- =====================================================================

create or replace function public.seed_merchant_onboarding()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  insert into public.notifications (merchant_id, title, body, deliver_at, published) values
    (NEW.id, 'Welcome to Stampfix! 🎉',
     'Thanks for signing up! Your account is being reviewed — approval usually takes 6–12 hours, and then your card goes live for real customers. You may get a quick call from our team; please pick up, as it helps us approve your business faster. In the meantime, set up and test your card from the sidebar.',
     now(), true),
    (NEW.id, 'Put your Stampfix card on the counter',
     'Once you''re live, open “Business page › QR code” to download your QR poster, print it, and place it by the till. It''s the quickest way to get customers enrolling themselves.',
     now() + interval '6 hours', true),
    (NEW.id, 'Bring your regulars on board',
     'Show returning customers your QR poster, or send them the link from your “Business page”. Every stamp keeps them coming back — all on their phone, nothing to install.',
     now() + interval '30 hours', true),
    (NEW.id, 'Ready for more? Unlock Stampfix Pro',
     'You''ve got the basics running. Pro adds Insights, multiple locations, custom branding, and priority support. Tap the upgrade button whenever you''re ready — no rush.',
     now() + interval '3 days', true);
  return NEW;
end $function$;

create or replace function public.notify_merchant_approval()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if NEW.approval_status is distinct from OLD.approval_status then
    if NEW.approval_status = 'approved' then
      insert into public.notifications (merchant_id, title, body, deliver_at, published)
      values (NEW.merchant_id,
        'You''re approved — your card is live! 🎉',
        'Great news: your account has been approved and your loyalty card is now live for real customers. Head to “Business page › QR code” to print your QR poster and start giving stamps.',
        now(), true);
    elsif NEW.approval_status = 'rejected' then
      insert into public.notifications (merchant_id, title, body, deliver_at, published)
      values (NEW.merchant_id,
        'Your account needs attention',
        'Unfortunately your account wasn''t approved'
          || case when coalesce(NEW.rejection_reason,'') <> '' then ': ' || NEW.rejection_reason else '.' end
          || E'\n\nPlease contact us at hello@stampfix.app and we''ll help you get sorted.',
        now(), true);
    end if;
  end if;
  return NEW;
end $function$;

-- Messages shops already have (the "card link" one first, it is more specific).
update public.notifications
   set body = replace(body, 'send them your card link from “Share & Promote”', 'send them the link from your “Business page”')
 where body like '%send them your card link from “Share & Promote”%';
update public.notifications
   set body = replace(body, '“Share & Promote”', '“Business page › QR code”')
 where body like '%“Share & Promote”%';
