-- ============================================================================
-- PEYMANO | Declaration wording v3.0-1404
-- Migration: 20261205190600_declaration_v3
--
-- The signing declaration stored next to every signature must be byte-for-byte
-- the sentence the signer read on screen. The text is rewritten here in place so
-- previously created functions keep their behaviour and only the wording changes.
-- ============================================================================

do $$
declare
  d text;
begin
  select pg_get_functiondef(p.oid) into d
    from pg_proc p
   where p.oid = 'public.contract_sign(uuid,uuid,text,text)'::regprocedure;

  -- «... قرارداد با کد X را خوانده‌ام و با آن موافقت می‌کنم.»
  -- «... قرارداد به شماره X را خوانده‌ام، از مفاد آن آگاهم و با امضای الکترونیکی آن موافقت می‌کنم.»
  d := replace(d, 'با کد ', 'به شماره ');
  d := replace(d, 'و با آن موافقت ', '، از مفاد آن آگاهم و با امضای الکترونیکی آن موافقت ');
  d := replace(d, 'v2.0-1404', 'v3.0-1404');

  execute d;
end $$;
