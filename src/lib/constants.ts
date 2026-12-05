import type { ContractStatus, VerificationStatus } from './types';

export const CONSENT_VERSION = 'v2.0-1404';
export const DECLARATION_VERSION = 'v2.0-1404';

export const VERIFICATION_STATUS: Record<
  VerificationStatus,
  { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'; hint: string }
> = {
  not_started: { label: 'شروع نشده', tone: 'neutral', hint: 'هنوز فرآیند احراز هویت را آغاز نکرده‌اید.' },
  profile_incomplete: { label: 'پروفایل ناقص', tone: 'warning', hint: 'برای شروع، اطلاعات هویتی خود را کامل کنید.' },
  waiting_for_submission: { label: 'در انتظار ارسال', tone: 'warning', hint: 'مدرک و ویدیو را بارگذاری و ارسال کنید.' },
  submitted: { label: 'ارسال شده', tone: 'info', hint: 'درخواست شما ثبت شد و در صف بررسی است.' },
  under_review: { label: 'در حال بررسی', tone: 'info', hint: 'کارشناس در حال بررسی مدارک شماست.' },
  approved: { label: 'تأیید شده', tone: 'success', hint: 'هویت شما تأیید شده است.' },
  rejected: { label: 'رد شده', tone: 'danger', hint: 'درخواست شما رد شده است. دلیل را مطالعه کنید.' },
  resubmission_required: { label: 'نیاز به ارسال مجدد', tone: 'warning', hint: 'لطفاً اطلاعات یا مدارک را اصلاح و دوباره ارسال کنید.' },
};

export const CONTRACT_STATUS: Record<
  ContractStatus,
  { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'; description: string }
> = {
  draft: { label: 'پیش‌نویس', tone: 'neutral', description: 'در حال تکمیل اطلاعات قرارداد' },
  in_review: { label: 'در حال بررسی', tone: 'info', description: 'در انتظار احراز هویت طرف اول' },
  awaiting_second_party: { label: 'منتظر طرف دوم', tone: 'warning', description: 'دعوت‌نامه ارسال شده است' },
  awaiting_signature: { label: 'آماده تأیید نهایی', tone: 'info', description: 'هر دو طرف باید نسخه نهایی را تأیید کنند' },
  completed: { label: 'تکمیل‌شده', tone: 'success', description: 'نسخه نهایی توسط هر دو طرف تأیید شد' },
  cancelled: { label: 'لغو شده', tone: 'danger', description: 'این قرارداد لغو شده است' },
};

export const CONTRACT_FILTERS = [
  { key: 'all', label: 'همه' },
  { key: 'draft', label: 'پیش‌نویس' },
  { key: 'in_review', label: 'در حال بررسی' },
  { key: 'awaiting_second_party', label: 'منتظر طرف دوم' },
  { key: 'completed', label: 'تکمیل‌شده' },
] as const;

export const ADMIN_ROLE_LABELS: Record<string, string> = {
  super_admin: 'مدیر ارشد',
  verification_reviewer: 'کارشناس احراز هویت',
  support_admin: 'پشتیبانی',
};

export const PARTY_ROLE_LABELS: Record<string, string> = {
  first_party: 'طرف اول',
  second_party: 'طرف دوم',
};

export const CURRENCIES = [
  { value: 'IRR', label: 'ریال ایران (IRR)' },
  { value: 'IRT', label: 'تومان (IRT)' },
  { value: 'USD', label: 'دلار آمریکا (USD)' },
  { value: 'EUR', label: 'یورو (EUR)' },
];

export interface TemplateSeed {
  slug: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  clauses: { key: string; title: string; body: string }[];
}

const commonClauses = (subject: string) => [
  {
    key: 'obligations_first',
    title: 'تعهدات طرف اول',
    body: `طرف اول متعهد می‌شود اطلاعات، محتوا و دسترسی‌های لازم برای انجام ${subject} را در زمان مقرر در اختیار طرف دوم قرار دهد و بازخوردهای خود را در بازه‌های توافق‌شده ارائه کند.`,
  },
  {
    key: 'obligations_second',
    title: 'تعهدات طرف دوم',
    body: `طرف دوم متعهد می‌شود ${subject} را مطابق شرح خدمات، با کیفیت متعارف حرفه‌ای و در بازه زمانی توافق‌شده انجام دهد و پیشرفت کار را به‌صورت منظم گزارش کند.`,
  },
  {
    key: 'revisions',
    title: 'سیاست بازبینی',
    body: 'تعداد بازبینی‌های شامل در این قرارداد مطابق بند پروژه است. بازبینی‌های مازاد تنها با توافق کتبی طرفین و در قالب الحاقیه یا سفارش جدید انجام می‌شود.',
  },
  {
    key: 'payment',
    title: 'شرایط پرداخت',
    body: 'مبالغ مقرر بر اساس جدول مالی این قرارداد و در مهلت‌های تعیین‌شده پرداخت می‌شود. تأخیر در پرداخت به‌مدت بیش از مهلت توافق‌شده، حق توقف کار را برای طرف دوم ایجاد می‌کند.',
  },
  {
    key: 'ip',
    title: 'مالکیت معنوی',
    body: 'پس از تسویه کامل مبلغ قرارداد، حقوق مادی و معنوی خروجی‌های نهایی به طرف اول منتقل می‌شود. حق نمایش نمونه‌کار برای طرف دوم در چارچوب عرف حرفه‌ای محفوظ است، مگر خلاف آن توافق شود.',
  },
  {
    key: 'confidentiality',
    title: 'محرمانگی',
    body: 'هر یک از طرفین متعهد می‌شود اطلاعات محرمانه طرف دیگر را که در جریان این همکاری در اختیار او قرار می‌گیرد، بدون اجازه کتبی افشا نکند. این تعهد پس از پایان قرارداد نیز معتبر است.',
  },
  {
    key: 'cancellation',
    title: 'فسخ و لغو',
    body: 'در صورت لغو قرارداد توسط طرف اول، هزینه‌های انجام‌شده تا زمان لغو بر عهده اوست. لغو توسط طرف دوم تنها با ارائه دلیل موجه و بازگرداندن پیش‌پرداخت‌های مصرف‌نشده امکان‌پذیر است.',
  },
  {
    key: 'delay',
    title: 'تأخیر و شرایط فورس‌ماژور',
    body: 'تأخیر ناشی از عوامل خارج از کنترل طرفین (حوادث غیرمترقبه، قطعی گسترده زیرساخت‌ها و مانند آن) موجب مسئولیت نیست؛ اما طرف متأثر موظف است موضوع را در نخستین فرصت اطلاع دهد.',
  },
  {
    key: 'dispute',
    title: 'حل اختلاف',
    body: 'اختلافات ابتدا از طریق مذاکره مستقیم و در بازه حداکثر سی روز حل‌وفصل می‌شود. در صورت عدم توافق، مرجع رسیدگی قانونی صالح خواهد بود. این قرارداد جایگزین مشاوره حقوقی تخصصی نیست.',
  },
];

export const TEMPLATE_SEEDS: TemplateSeed[] = [
  {
    slug: 'logo-design',
    title: 'قرارداد طراحی لوگو',
    description: 'طراحی نشانه، نسخه‌های کاربردی و تحویل فایل‌های نهایی برند.',
    category: 'هویت بصری',
    icon: 'sparkles',
    clauses: commonClauses('طراحی لوگو'),
  },
  {
    slug: 'brand-identity',
    title: 'قرارداد طراحی هویت برند',
    description: 'هویت بصری کامل شامل لوگو، رنگ، تایپوگرافی و کتاب برند.',
    category: 'هویت بصری',
    icon: 'palette',
    clauses: commonClauses('طراحی هویت برند'),
  },
  {
    slug: 'font-design',
    title: 'قرارداد طراحی فونت',
    description: 'طراحی و توسعه فونت اختصاصی فارسی با تحویل فایل‌های وب و دسکتاپ.',
    category: 'تایپوگرافی',
    icon: 'type',
    clauses: commonClauses('طراحی فونت'),
  },
  {
    slug: 'packaging',
    title: 'قرارداد طراحی بسته‌بندی',
    description: 'طراحی جعبه و بسته‌بندی محصول با دی‌لاین و راهنمای چاپ.',
    category: 'چاپ و بسته‌بندی',
    icon: 'package',
    clauses: commonClauses('طراحی بسته‌بندی'),
  },
  {
    slug: 'banner',
    title: 'قرارداد طراحی بنر',
    description: 'طراحی بنر تبلیغاتی چاپی یا دیجیتال در سایزهای توافق‌شده.',
    category: 'تبلیغات',
    icon: 'image',
    clauses: commonClauses('طراحی بنر'),
  },
  {
    slug: 'catalog',
    title: 'قرارداد طراحی کاتالوگ و بروشور',
    description: 'طراحی و صفحه‌آرایی کاتالوگ یا بروشور با فایل آماده چاپ.',
    category: 'چاپ و بسته‌بندی',
    icon: 'book',
    clauses: commonClauses('طراحی کاتالوگ و بروشور'),
  },
  {
    slug: 'social-content',
    title: 'قرارداد طراحی محتوای شبکه‌های اجتماعی',
    description: 'تولید پست و استوری با تقویم محتوایی مشخص.',
    category: 'محتوای دیجیتال',
    icon: 'instagram',
    clauses: commonClauses('طراحی محتوای شبکه‌های اجتماعی'),
  },
  {
    slug: 'illustration',
    title: 'قرارداد طراحی تصویرسازی',
    description: 'تصویرسازی اختصاصی برای کمپین، کتاب یا محصول.',
    category: 'هویت بصری',
    icon: 'brush',
    clauses: commonClauses('تصویرسازی'),
  },
  {
    slug: 'motion',
    title: 'قرارداد موشن گرافیک',
    description: 'ساخت ویدیوی موشن گرافیک با صداگذاری و خروجی نهایی.',
    category: 'محتوای دیجیتال',
    icon: 'film',
    clauses: commonClauses('موشن گرافیک'),
  },
  {
    slug: 'website-design',
    title: 'قرارداد طراحی وب‌سایت',
    description: 'طراحی رابط کاربری و پیاده‌سازی سایت با تحویل نسخه نهایی.',
    category: 'وب',
    icon: 'monitor',
    clauses: commonClauses('طراحی وب‌سایت'),
  },
  {
    slug: 'custom',
    title: 'قرارداد سفارشی',
    description: 'قرارداد آزاد برای همکاری‌های خاص با بندهای قابل ویرایش.',
    category: 'عمومی',
    icon: 'file-text',
    clauses: commonClauses('موضوع قرارداد'),
  },
];

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8MB per identity document
export const MAX_VIDEO_BYTES = 40 * 1024 * 1024; // 40MB verification video
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
export const INVITATION_TTL_HOURS = 72;
