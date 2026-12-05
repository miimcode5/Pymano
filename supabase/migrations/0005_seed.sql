-- ============================================================================
-- PEYMANO · 0005 — safe seed data (no personal information)
-- Contract templates and the administrator permission matrix.
-- ============================================================================

insert into public.admin_permissions (role, capability, allowed) values
  ('reviewer', 'verification.read', true),
  ('reviewer', 'verification.decide', true),
  ('reviewer', 'verification.files.read', true),
  ('reviewer', 'audit.read', true),
  ('reviewer', 'templates.write', false),
  ('reviewer', 'users.roles.write', false),
  ('support_admin', 'verification.read', true),
  ('support_admin', 'verification.decide', false),
  ('support_admin', 'verification.files.read', false),
  ('support_admin', 'audit.read', true),
  ('support_admin', 'templates.write', false),
  ('support_admin', 'users.roles.write', false),
  ('super_admin', 'verification.read', true),
  ('super_admin', 'verification.decide', true),
  ('super_admin', 'verification.files.read', true),
  ('super_admin', 'audit.read', true),
  ('super_admin', 'templates.write', true),
  ('super_admin', 'users.roles.write', true)
on conflict (role, capability) do update set allowed = excluded.allowed;

insert into public.contract_templates (slug, title, description, category, icon, sort, enabled, default_clauses) values
  ('logo-design', 'قرارداد طراحی لوگو',
   'طراحی نشانه، نسخه‌های افقی و عمودی، فایل‌های وکتور و راهنمای کوتاه استفاده.',
   'هویت بصری', 'PenTool', 1, true,
   array['responsibilities_first','responsibilities_second','deliverables','revisions','payment','intellectual_property','confidentiality','cancellation','termination','delays','dispute']),
  ('brand-identity', 'قرارداد طراحی هویت بصری',
   'لوگو، پالت رنگی، تایپوگرافی نوشتاری، الگوهای گرافیکی و کتاب راهنما.',
   'هویت بصری', 'Palette', 2, true,
   array['responsibilities_first','responsibilities_second','deliverables','revisions','payment','intellectual_property','confidentiality','cancellation','termination','delays','dispute']),
  ('typeface-design', 'قرارداد طراحی فونت',
   'طراحی حروف‌نگاری فارسی، تعریف وزن‌ها، کرشن‌ها و تحویل فایل‌های نهایی.',
   'تایپوگرافی', 'Type', 3, true,
   array['responsibilities_first','responsibilities_second','deliverables','revisions','payment','intellectual_property','confidentiality','cancellation','termination','delays','dispute']),
  ('packaging-design', 'قرارداد طراحی بسته‌بندی',
   'طراحی بسته، ماکاپ سه‌بعدی، نقشه برش و فایل آماده چاپ.',
   'چاپ', 'Package', 4, true,
   array['responsibilities_first','responsibilities_second','deliverables','revisions','payment','intellectual_property','confidentiality','cancellation','termination','delays','dispute']),
  ('banner-design', 'قرارداد طراحی بنر',
   'بنر تبلیغاتی، سازه‌های چاپی و نسخه‌های دیجیتال شبکه‌های اجتماعی.',
   'چاپ', 'Image', 5, true,
   array['responsibilities_first','responsibilities_second','deliverables','revisions','payment','intellectual_property','confidentiality','cancellation','termination','delays','dispute']),
  ('catalog-brochure', 'قرارداد طراحی کاتالوگ و بروشور',
   'صفحه‌آرایی، تصویرسازی محتوایی و آماده‌سازی فایل چاپ کاتالوگ.',
   'چاپ', 'BookOpen', 6, true,
   array['responsibilities_first','responsibilities_second','deliverables','revisions','payment','intellectual_property','confidentiality','cancellation','termination','delays','dispute']),
  ('social-content', 'قرارداد طراحی محتوای شبکه‌های اجتماعی',
   'تقویم محتوا، پست‌ها، استوری‌ها و قالب‌های قابل استفاده مجدد.',
   'دیجیتال', 'Instagram', 7, true,
   array['responsibilities_first','responsibilities_second','deliverables','revisions','payment','intellectual_property','confidentiality','cancellation','termination','delays','dispute']),
  ('illustration', 'قرارداد تصویرسازی',
   'تصویرسازی دیجیتال، کاراکتر و صحنه با تحویل فایل‌های لایه‌باز.',
   'تصویرسازی', 'Brush', 8, true,
   array['responsibilities_first','responsibilities_second','deliverables','revisions','payment','intellectual_property','confidentiality','cancellation','termination','delays','dispute']),
  ('motion-graphics', 'قرارداد موشن گرافیک',
   'انیمیشن، ویدیوی معرفی، صداگذاری و تحویل نسخه‌های مختلف.',
   'دیجیتال', 'Clapperboard', 9, true,
   array['responsibilities_first','responsibilities_second','deliverables','revisions','payment','intellectual_property','confidentiality','cancellation','termination','delays','dispute']),
  ('website-design', 'قرارداد طراحی وب‌سایت',
   'طراحی رابط کاربری، پیاده‌سازی، ریسپانسیو و تحویل راهنما.',
   'دیجیتال', 'Monitor', 10, true,
   array['responsibilities_first','responsibilities_second','deliverables','revisions','payment','intellectual_property','confidentiality','cancellation','termination','delays','dispute']),
  ('custom', 'قرارداد دلخواه',
   'ساخت قرارداد از ابتدا با انتخاب آزاد بندها و تعریف دامنه اختصاصی.',
   'عمومی', 'FileText', 11, true,
   array['responsibilities_first','responsibilities_second','deliverables','revisions','payment','intellectual_property','confidentiality','cancellation','termination','delays','dispute'])
on conflict (slug) do update
  set title = excluded.title,
      description = excluded.description,
      category = excluded.category,
      icon = excluded.icon,
      sort = excluded.sort,
      default_clauses = excluded.default_clauses;

-- Bootstrap the first administrator (run once, after that user has signed up):
--   update public.profiles set role = 'super_admin' where email = 'you@example.com';
