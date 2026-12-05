import type { Clause, ContractTemplate } from './types'

/** Administrator-managed clause library (seed). Text is a drafting template,
 *  not legal advice — the UI states this explicitly. */
export const CLAUSE_LIBRARY: Record<string, { title: string; body: string }> = {
  responsibilities_first: {
    title: 'تعهدات کارفرما',
    body:
      'کارفرما متعهد می‌شود اطلاعات، محتوا و دسترسی‌های لازم برای انجام پروژه را در زمان توافق‌شده در اختیار پیمانکار قرار دهد. تأخیر در ارائه این موارد، مهلت تحویل را به همان میزان تمدید می‌کند. کارفرما مسئول صحت محتوای ارائه‌شده است.',
  },
  responsibilities_second: {
    title: 'تعهدات پیمانکار',
    body:
      'پیمانکار متعهد می‌شود خدمات موضوع قرارداد را با رعایت استانداردهای حرفه‌ای، در محدوده توافق‌شده و مطابق زمان‌بندی انجام دهد و در جریان پیشرفت پروژه گزارش منظم ارائه کند. پیمانکار حق واگذاری کل پروژه به شخص ثالث را بدون موافقت کتبی کارفرما ندارد.',
  },
  deliverables: {
    title: 'تحویل‌شدنی‌ها و تحویل نهایی',
    body:
      'فهرست تحویل‌شدنی‌ها در بخش «اطلاعات پروژه» این قرارداد مشخص شده است. تحویل نهایی پس از تأیید کارفرما یا پس از گذشت ۷ روز از ارائه آخرین نسخه بدون اعلام ایراد مکتوب، انجام‌شده تلقی می‌شود.',
  },
  revisions: {
    title: 'سیاست بازبینی',
    body:
      'تعداد بازبینی‌های رایگان در بخش «اطلاعات پروژه» تعیین شده است. بازبینی‌های مازاد بر این تعداد، با توافق طرفین و بر اساس نرخ ساعتی یا مبلغ توافق‌شده جدید انجام می‌شود. تغییر بنیادین در دامنه پروژه، بازنگری قرارداد را ضروری می‌کند.',
  },
  payment: {
    title: 'شرایط پرداخت',
    body:
      'مبالغ و زمان‌بندی پرداخت در بخش «شرایط مالی» ذکر شده است. هر پرداخت پس از تأیید مرحله مربوطه سررسید می‌شود. تأخیر بیش از ۱۰ روز کاری در پرداخت، حق توقف کار تا زمان تسویه را برای پیمانکار ایجاد می‌کند.',
  },
  intellectual_property: {
    title: 'مالکیت معنوی',
    body:
      'پس از تسویه کامل مبلغ قرارداد، حقوق مادی و معنوی خروجی نهایی پروژه به کارفرما منتقل می‌شود. پیمانکار حق نمایش اثر در نمونه‌کارهای خود را حفظ می‌کند، مگر آنکه طرفین به‌صورت مکتوب ترتیب دیگری توافق کنند. فایل‌های منبع تنها در صورت توافق صریح تحویل داده می‌شوند.',
  },
  confidentiality: {
    title: 'محرمانگی',
    body:
      'طرفین متعهد می‌شوند اطلاعات محرمانه یکدیگر را در طول اجرا و پس از پایان قرارداد افشا نکنند. این تعهد شامل اطلاعات فنی، تجاری، مالی و داده‌های شخصی است و به مدت سه سال پس از پایان قرارداد معتبر باقی می‌ماند.',
  },
  cancellation: {
    title: 'لغو قرارداد',
    body:
      'کارفرما می‌تواند با اعلام کتبی، قرارداد را لغو کند؛ در این حالت هزینه کارهای انجام‌شده تا تاریخ لغو و تعهدات مالی سررسیدشده پرداخت می‌شود. پیمانکار نیز در صورت عدم پرداخت یا عدم همکاری کارفرما می‌تواند با اعلام کتبی قرارداد را فسخ کند.',
  },
  termination: {
    title: 'خاتمه و فسخ',
    body:
      'هر طرف در صورت نقض اساسی تعهدات قراردادی، پس از اعلام کتبی و گذشت ۷ روز بدون رفع نقض، حق فسخ قرارداد را دارد. فسخ، تعهدات مربوط به محرمانگی و مالکیت معنوی را از بین نمی‌برد.',
  },
  delays: {
    title: 'تأخیر و فورس ماژور',
    body:
      'هیچ‌یک از طرفین در برابر تأخیر ناشی از حوادث غیرقابل پیش‌بینی و خارج از کنترل (مانند قطعی گسترده اینترنت، بلایای طبیعی یا محدودیت‌های قانونی) مسئول نیست؛ در این صورت مهلت‌ها به‌مدت وقفه تمدید می‌شود.',
  },
  dispute: {
    title: 'حل اختلاف',
    body:
      'طرفین ابتدا از طریق مذاکره مستقیم برای حل اختلاف تلاش می‌کنند. در صورت عدم توافق، موضوع از طریق داوری مرضی‌الطرفین و در صورت نبود توافق، مراجع قانونی صالح پیگیری می‌شود. اسناد و نسخه‌های ثبت‌شده در سامانه پیمانو به‌عنوان ادله پذیرفته می‌شود.',
  },
  additional: {
    title: 'شروط اضافی',
    body:
      'هرگونه شرط، تغییر یا الحاق به این قرارداد تنها در قالب نسخه جدید سامانه و با تأیید هر دو طرف معتبر است. توافق‌های شفاهی فاقد اثر قراردادی است.',
  },
}

export const CLAUSE_ORDER = [
  'responsibilities_first',
  'responsibilities_second',
  'deliverables',
  'revisions',
  'payment',
  'intellectual_property',
  'confidentiality',
  'cancellation',
  'termination',
  'delays',
  'dispute',
  'additional',
]

export function buildClauses(slugs: string[], overrides?: Record<string, string>): Clause[] {
  return CLAUSE_ORDER.filter((slug) => slugs.includes(slug)).map((slug) => ({
    slug,
    title: CLAUSE_LIBRARY[slug].title,
    body: overrides?.[slug] ?? CLAUSE_LIBRARY[slug].body,
    enabled: true,
  }))
}

const BASE_CLAUSES = CLAUSE_ORDER.filter((c) => c !== 'additional')

export const CONTRACT_TEMPLATES: Omit<ContractTemplate, 'id' | 'sort'>[] = [
  {
    slug: 'logo-design',
    title: 'قرارداد طراحی لوگو',
    description: 'طراحی نشانه، نسخه‌های افقی و عمودی، فایل‌های وکتور و راهنمای کوتاه استفاده.',
    category: 'هویت بصری',
    icon: 'PenTool',
    enabled: true,
    default_clauses: BASE_CLAUSES,
  },
  {
    slug: 'brand-identity',
    title: 'قرارداد طراحی هویت بصری',
    description: 'لوگو، پالت رنگی، تایپوگرافی نوشتاری، الگوهای گرافیکی و کتاب راهنما.',
    category: 'هویت بصری',
    icon: 'Palette',
    enabled: true,
    default_clauses: BASE_CLAUSES,
  },
  {
    slug: 'typeface-design',
    title: 'قرارداد طراحی فونت',
    description: 'طراحی حروف‌نگاری فارسی، تعریف وزن‌ها، کرشن‌ها و تحویل فایل‌های نهایی.',
    category: 'تایپوگرافی',
    icon: 'Type',
    enabled: true,
    default_clauses: BASE_CLAUSES,
  },
  {
    slug: 'packaging-design',
    title: 'قرارداد طراحی بسته‌بندی',
    description: 'طراحی بسته، ماکاپ سه‌بعدی، نقشه برش و فایل آماده چاپ.',
    category: 'چاپ',
    icon: 'Package',
    enabled: true,
    default_clauses: BASE_CLAUSES,
  },
  {
    slug: 'banner-design',
    title: 'قرارداد طراحی بنر',
    description: 'بنر تبلیغاتی، سازه‌های چاپی و نسخه‌های دیجیتال شبکه‌های اجتماعی.',
    category: 'چاپ',
    icon: 'Image',
    enabled: true,
    default_clauses: BASE_CLAUSES,
  },
  {
    slug: 'catalog-brochure',
    title: 'قرارداد طراحی کاتالوگ و بروشور',
    description: 'صفحه‌آرایی، تصویرسازی محتوایی و آماده‌سازی فایل چاپ کاتالوگ.',
    category: 'چاپ',
    icon: 'BookOpen',
    enabled: true,
    default_clauses: BASE_CLAUSES,
  },
  {
    slug: 'social-content',
    title: 'قرارداد طراحی محتوای شبکه‌های اجتماعی',
    description: 'تقویم محتوا، پست‌ها، استوری‌ها و قالب‌های قابل استفاده مجدد.',
    category: 'دیجیتال',
    icon: 'Instagram',
    enabled: true,
    default_clauses: BASE_CLAUSES,
  },
  {
    slug: 'illustration',
    title: 'قرارداد تصویرسازی',
    description: 'تصویرسازی دیجیتال، کاراکتر و صحنه با تحویل فایل‌های لایه‌باز.',
    category: 'تصویرسازی',
    icon: 'Brush',
    enabled: true,
    default_clauses: BASE_CLAUSES,
  },
  {
    slug: 'motion-graphics',
    title: 'قرارداد موشن گرافیک',
    description: 'انیمیشن، ویدیوی معرفی، صداگذاری و تحویل نسخه‌های مختلف.',
    category: 'دیجیتال',
    icon: 'Clapperboard',
    enabled: true,
    default_clauses: BASE_CLAUSES,
  },
  {
    slug: 'website-design',
    title: 'قرارداد طراحی وب‌سایت',
    description: 'طراحی رابط کاربری، پیاده‌سازی، ریسپانسیو و تحویل راهنما.',
    category: 'دیجیتال',
    icon: 'Monitor',
    enabled: true,
    default_clauses: BASE_CLAUSES,
  },
  {
    slug: 'custom',
    title: 'قرارداد دلخواه',
    description: 'ساخت قرارداد از ابتدا با انتخاب آزاد بندها و تعریف دامنه اختصاصی.',
    category: 'عمومی',
    icon: 'FileText',
    enabled: true,
    default_clauses: BASE_CLAUSES,
  },
]

export function templateTitles(): Record<string, string> {
  return CONTRACT_TEMPLATES.reduce<Record<string, string>>((acc, t) => {
    acc[t.slug] = t.title
    return acc
  }, {})
}
