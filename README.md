# پیمانو | PEYMANO

سامانه ساخت قرارداد آنلاین و احراز هویت طرفین، با رابط کاربری فارسی و راست‌به‌چپ.

پیمانو اجازه می‌دهد یک قرارداد طراحی/خلق‌و‌محصول را در شش گام بسازید، طرف دوم را با دعوت‌نامه یک‌بارمصرف اضافه کنید، هویت هر دو طرف را با مدرک و چالش ویدیویی به بررسی انسانی بسپارید و در پایان نسخه امضاشده با هش SHA-256 و خروجی PDF/DOCX دریافت کنید.

---

## وضعیت فعلی (شفاف و بدون ادعای اضافه)

| مورد | وضعیت |
| --- | --- |
| کد و مخزن | عمومی: `miimcode5/Pymano` — شاخه `main` |
| آدرس منتشرشده | ✅ **https://miimcode5.github.io/Pymano/** |
| بیلد تولیدی | ✅ `tsc -b` بدون خطا، `vite build` موفق |
| تست | ✅ ۲۶ تست Vitest در ۵ فایل |
| لینت | ✅ ESLint با `--max-warnings 0` |
| استقرار | ✅ GitHub Actions: نصب، لینت، تست، بیلد، آپلود و انتشار روی Pages |
| بررسی زنده | ✅ Playwright روی نسخه منتشرشده: رندر لندینگ، صفحه ورود و بازیابی مسیر عمیق |
| پروژه Supabase | ⛔ اعتبارنامه Supabase در این نشست با خطای 401 رد شد؛ مهاجرت‌ها و Edge Functions آماده‌اند اما روی پروژه واقعی اجرا نشده‌اند. |
| فایل و پروتوتایپ Figma | ⛔ ابزار Figma فقط خواندن دارد و امکان ساخت فایل/پروتوتایپ وجود ندارد؛ سیستم طراحی به‌صورت مستندات + پیاده‌سازی کد تحویل شده است. |

اگر متغیرهای `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY` تنظیم نشده باشند، برنامه در **حالت نمایشی** با ذخیره‌سازی محلی مرورگر اجرا می‌شود و این وضعیت در رابط کاربری (نشان «حالت نمایشی») اعلام می‌شود.

---

## اجرای محلی

```bash
npm ci
npm run dev        # http://localhost:5173/Pymano/
npm run test       # ۲۳ تست
npm run lint
npm run build      # tsc -b && vite build
npm run preview
```

### حالت نمایشی

بدون هیچ کلید خارجی، دو حساب نمونه در دسترس است:

- مدیر ارشد: `admin@peymano.ir` / `Peymano@1404`
- بازبین: `reviewer@peymano.ir` / `Peymano@1404`

داده‌ها فقط در همان مرورگر ذخیره می‌شوند. این حساب‌ها در حالت Supabase وجود ندارند و نباید ساخته شوند.

---

## اتصال به Supabase

1. یک پروژه Supabase بسازید.
2. فایل‌های `supabase/migrations/` را به ترتیب در SQL Editor اجرا کنید:
   `0001_schema.sql` → `0002_rls.sql` → `0003_functions.sql` → `0004_storage.sql` → `0005_seed.sql`
3. توابع لبه را مستقر کنید (`supabase functions deploy create-invitation submit-verification review-verification sign-contract`).
4. دو Secret در GitHub Actions بسازید: `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY`.
5. پس از ثبت‌نام اولین کاربر، نقش او را یک بار به مدیر ارشد ارتقا دهید:

```sql
update public.profiles set role = 'super_admin' where email = 'you@example.com';
```

> کلید `service_role` هرگز در مخزن، فرانت‌اند یا مستندات قرار نمی‌گیرد. عملیات حساس صرفاً در Edge Functions و توابع `security definer` اجرا می‌شوند.

---

## استقرار روی GitHub Pages

استقرار خودکار است: هر ادغام روی `main` ورک‌فلوی `PEYMANO · Verify & Deploy` را اجرا می‌کند و پس از موفقیت، ورک‌فلوی `PEYMANO · Live smoke check` نسخه منتشرشده را در Chromium باز و بررسی می‌کند.

- آدرس: `https://miimcode5.github.io/Pymano/`
- منبع Pages: **GitHub Actions**
- گزارش بررسی زنده در شاخه `smoke-report` ذخیره می‌شود.

مسیر پایه در `vite.config.ts` روی `/Pymano/` تنظیم شده است. مسیرهای عمیق با `public/404.html` و اسکریپت بازیابی مسیر در `index.html` پشتیبانی می‌شوند (مسیریابی بر پایه تاریخچه مرورگر، نه هش).

---

## معماری

```
src/
  lib/          لایه دامنه: types, backend abstraction (demo + supabase), flow, crypto, contracts, pdf, docx
  components/   سیستم طراحی مشترک: ui.tsx, Shell, Logo, Avatar, ContractDocument, guards
  pages/        ۳۳ صفحه: عمومی، احراز هویت، قراردادها، احراز هویت هویتی، پنل مدیریت
supabase/
  migrations/   اسکیما، RLS، توابع، باکت‌های خصوصی، seed
  functions/    create-invitation, submit-verification, review-verification, sign-contract
```

### مدل امنیتی

- RLS روی همه جدول‌های عمومی؛ هر کاربر فقط ردیف‌های خودش را می‌بیند.
- نقش کاربر از سمت کلاینت قابل تغییر نیست (ستون `role` از grant به‌روزرسانی خارج شده است).
- دعوت‌نامه: توکن ۲۵۶ بیتی، تنها هش آن ذخیره می‌شود، یک‌بارمصرف، متصل به ایمیل، ۱۴ روز اعتبار.
- امضا: هش SHA-256 نسخه در سرور بازمحاسبه می‌شود؛ ردیف‌های امضا با تریگر در برابر تغییر و حذف محافظت می‌شوند.
- باکت‌های `identity-documents`، `verification-videos` و `finalized-contracts` خصوصی هستند و دسترسی فقط از مسیر مجاز/امضا‌شده انجام می‌شود.
- تصمیم احراز هویت انسانی است؛ هیچ تشخیص چهره یا سنجش زنده‌بودنی در محصول وجود ندارد.

---

## مستندات

- `docs/DELIVERY.md` — گزارش تحویل فارسی
- `docs/DEPLOYMENT.md` — چک‌لیست استقرار و رفع اشکال
- `docs/DESIGN-SYSTEM.md` — پالت، تایپوگرافی، اجزای رابط
- Notion: `PEYMANO | پیمانو` (PRD، طراحی، معماری، امنیت، QA، استقرار، تغییرات)

## منابع و اعتبار

فونت‌های رسمی **لحظه** و **کلمه** از Google Drive پروژه دریافت و به‌صورت محلی در `src/fonts/` و `public/fonts/` نگهداری می‌شوند؛ هیچ CDN یا Google Fonts استفاده نمی‌شود. لوگو با وکتورسازی مسیرهای اصلی (بدون تصویر جاسازی‌شده) بازتولید شده و هندسه آن تغییر نکرده است.
