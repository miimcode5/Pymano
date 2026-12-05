import { ContractData, VerificationRequest, UserProfile, IdentityProfile, NotificationItem, ContractTemplate } from '@/types';
import { generateUUID, generateReferenceId, generateInvitationToken } from '@/utils/crypto';

const STORAGE_KEYS = {
  CONTRACTS: 'peymano_contracts',
  VERIFICATIONS: 'peymano_verifications',
  USER: 'peymano_current_user',
  IDENTITY: 'peymano_identity_profile',
  NOTIFICATIONS: 'peymano_notifications',
  TEMPLATES: 'peymano_templates',
};

// Initial Seed User
export const INITIAL_USER: UserProfile = {
  id: 'usr-9281-peymano-creator',
  email: 'designer@peymano.ir',
  full_name: 'سروش کاویانی',
  avatar_seed: 'soroush-kaviani-seed-9281',
  role: 'super_admin', // Super Admin role for full review/management capabilities
  created_at: '۱۴۰۵/۰۹/۰۱',
};

// Initial Identity Profile
export const INITIAL_IDENTITY: IdentityProfile = {
  first_name: 'سروش',
  last_name: 'کاویانی',
  legal_name: 'سروش کاویانی',
  national_id: '0041231836',
  phone: '09121234567',
  address: 'تهران، خیابان شریعتی، بالاتر از پل رومی، پلاک ۴۲',
  birth_date: '1370/04/15',
  is_verified: true,
  verified_at: '۱۴۰۵/۰۹/۱۰',
};

// Initial Contract Templates (from Part 12)
export const INITIAL_TEMPLATES: ContractTemplate[] = [
  {
    id: 'tpl-1',
    slug: 'logo-design',
    title: 'قرارداد طراحی لوگو',
    category: 'طراحی گرافیک',
    description: 'تنظیم قرارداد رسمی طراحی نشانه، نماد تصویری و مونوگرام اختصاصی مطابق استانداردهای انجمن صنفی طراحان گرافیک ایران.',
    icon: 'PenTool',
    is_active: true,
    default_clauses: [
      {
        number: 'ماده ۱',
        title: 'موضوع قرارداد',
        content: 'موضوع این قرارداد، طراحی نشانه و نماد بصری اختصاصی بر مبنای بریف ارائه‌شده توسط کارفرما می‌باشد. جزئیات هنری و فنی بر اساس مشخصات اعلام‌شده توسط طرف اول و توافق کتبی طرفین تعیین و نهایی می‌گردد.',
        is_active: true,
      },
      {
        number: 'ماده ۲',
        title: 'مدت قرارداد و زمان‌بندی',
        content: 'مدت اجرای موضوع قرارداد از تاریخ تایید پیش‌پرداخت به مدت ۲۰ روز کاری پیش‌بینی می‌شود. هر اقدام موثر نیازمند دریافت اطلاعات و بازخورد بهنگام از سوی کارفرما است. هرگونه تاخیر کارفرما در بازبینی پیش‌نویس‌ها عینا به مدت قرارداد می‌افزاید.',
        is_active: true,
      },
      {
        number: 'ماده ۳',
        title: 'مبلغ قرارداد و شیوه پرداخت',
        content: 'مبلغ کل قرارداد طبق توافق طرفین تعیین و خالص دریافتی طراح خواهد بود. هرگونه مالیات، عوارض یا بیمه متعلقه قانونی به عهده کارفرما است. نحوه پرداخت: ۵۰٪ پیش‌پرداخت هنگام عقد قرارداد و ۵۰٪ همزمان با تحویل نهایی و تایید فایل‌های سورس.',
        is_active: true,
      },
      {
        number: 'ماده ۴',
        title: 'تحویل و خروجی‌ها',
        content: 'طرف دوم پس از تایید نهایی اتود انتخابی، فایل‌های برداری (وکتور) اصلی شامل نسخه‌های AI، EPS، SVG به انضمام خروجی‌های شطرنجی PNG بدون پس‌زمینه و PDF استاندارد چاپی را به کارفرما تسلیم می‌نماید.',
        is_active: true,
      },
      {
        number: 'ماده ۵',
        title: 'تعهدات طرف اول (کارفرما)',
        content: 'طرف اول متعهد است اطلاعات لازم و پاسخگویی به اتودها را ظرف حداکثر ۴۸ ساعت کاری به طراح منعکس نماید. بازبینی محتوا و تایید نهایی بر عهده کارفرما است و تغییرات خارج از بریف مصوب، مشمول هزینه و زمان‌بندی جداگانه خواهد بود.',
        is_active: true,
      },
      {
        number: 'ماده ۶',
        title: 'تعهدات طرف دوم (طراح)',
        content: 'طرف دوم موظف است اصول حرفه‌ای و استانداردهای طراحی را رعایت نموده و اثری اصیل، متمایز و عاری از هرگونه کپی‌برداری غیرمجاز را تولید و در مهلت مقرر تحویل نماید.',
        is_active: true,
      },
      {
        number: 'ماده ۷',
        title: 'مالکیت معنوی و نمونه‌کار',
        content: 'مالکیت مادی و حق بهره‌برداری اقتصادی از اثر پس از تسویه حساب کامل مالی به کارفرما واگذار می‌گردد. حقوق معنوی نام بردن از مولف و حق نمایش اثر در نمونه‌کار شخصی و مسابقات طراح برای طرف دوم محفوظ است.',
        is_active: true,
      },
      {
        number: 'ماده ۸',
        title: 'فسخ قرارداد',
        content: 'در صورت تمایل کارفرما به فسخ پس از ارائه اتودهای اولیه، مبالغ پرداختی بابت دستمزد ایده‌پردازی مسترد نمی‌گردد. در صورت عدم ایفای تعهدات اساسی توسط هر یک از طرفین، طرف دیگر حق اخطار کتبی و فسخ خواهد داشت.',
        is_active: true,
      },
      {
        number: 'ماده ۹',
        title: 'حل اختلاف و فورس‌ماژور',
        content: 'کلیه اختلافات ناشی از این قرارداد در ابتدا از طریق مذاکره مسالمت‌آمیز و در صورت عدم توافق، از طریق داوری هیئت حل اختلاف انجمن صنفی طراحان گرافیک ایران حل و فصل خواهد شد. حوادث غیرمترقبه تابع احکام فورس‌ماژور قانون مدنی است.',
        is_active: true,
      },
      {
        number: 'ماده ۱۰',
        title: 'اجرای قرارداد',
        content: 'این قرارداد بر اساس مفاد ماده ۱۰ قانون مدنی جمهوری اسلامی ایران تنظیم و پس از تایید هویت و امضای الکترونیک دوطرفه در سامانه پیمانو، برای طرفین و قائم‌مقام قانونی آنان کاملا معتبر و لازم‌الاتباع می‌باشد.',
        is_active: true,
      }
    ]
  },
  {
    id: 'tpl-2',
    slug: 'brand-identity',
    title: 'قرارداد طراحی هویت بصری',
    category: 'برندینگ',
    description: 'قرارداد جامع توسعه هویت بصری یکپارچه، راهنمای برند، پالت رنگ و طراحی اقلام اداری و بازاریابی.',
    icon: 'Layers',
    is_active: true,
    default_clauses: []
  },
  {
    id: 'tpl-3',
    slug: 'font-design',
    title: 'قرارداد طراحی فونت',
    category: 'تایپوگرافی',
    description: 'طراحی قلم و تایپ‌فیس فارسی اختصاصی، اصلاح گلیف‌ها و ارائه فرمت‌های استاندارد وب و نشر.',
    icon: 'Type',
    is_active: true,
    default_clauses: []
  },
  {
    id: 'tpl-4',
    slug: 'packaging',
    title: 'قرارداد طراحی بسته‌بندی',
    category: 'بسته‌بندی',
    description: 'طراحی ساختار، جعبه و لیبل محصولات تجاری منطبق با استاندارد قالب، خط تیغ و چاپخانه.',
    icon: 'Package',
    is_active: true,
    default_clauses: []
  },
  {
    id: 'tpl-5',
    slug: 'poster-banner',
    title: 'قرارداد طراحی پوستر و بنر',
    category: 'تبلیغات',
    description: 'طراحی پوسترهای رویدادی، تبلیغات محیطی و بیلبوردهای شهری با رزولوشن بالای چاپی.',
    icon: 'Image',
    is_active: true,
    default_clauses: []
  },
  {
    id: 'tpl-6',
    slug: 'catalog-brochure',
    title: 'قرارداد طراحی کاتالوگ و بروشور',
    category: 'نشر و چاپ',
    description: 'طراحی و صفحه‌آرایی کاتالوگ‌های معرفی محصولات شرکتی، کتابچه‌های سازمانی و بروشورهای بازاریابی.',
    icon: 'BookOpen',
    is_active: true,
    default_clauses: []
  },
  {
    id: 'tpl-7',
    slug: 'ui-ux-design',
    title: 'قرارداد طراحی رابط کاربری (UI/UX)',
    category: 'طراحی محصول',
    description: 'طراحی تجربه کاربری، دیزاین سیستم در فیگما و پروتوتایپ صفحات وب‌سایت یا اپلیکیشن موبایل.',
    icon: 'Layout',
    is_active: true,
    default_clauses: []
  },
  {
    id: 'tpl-8',
    slug: 'illustration',
    title: 'قرارداد تصویرسازی',
    category: 'هنر دیجیتال',
    description: 'خلق کاراکتر و تصویرسازی کتاب یا کمپین با حقوق انتشار و استفاده انحصاری.',
    icon: 'Palette',
    is_active: true,
    default_clauses: []
  },
  {
    id: 'tpl-9',
    slug: 'motion-graphics',
    title: 'قرارداد موشن گرافیک',
    category: 'ویدیو و انیمیشن',
    description: 'طراحی انیمیشن دوبعدی، تیزرهای تبلیغاتی و اینتروهای متحرک بر اساس استوری‌بورد مصوب.',
    icon: 'Film',
    is_active: true,
    default_clauses: []
  },
  {
    id: 'tpl-10',
    slug: 'social-media',
    title: 'قرارداد طراحی محتوای شبکه‌های اجتماعی',
    category: 'دیجیتال مارکتینگ',
    description: 'طراحی قالب، پست‌ها و استوری‌های گرافیکی اختصاصی برای صفحات اینستاگرام و شبکه‌های اجتماعی.',
    icon: 'Share2',
    is_active: true,
    default_clauses: []
  },
  {
    id: 'tpl-11',
    slug: 'custom-contract',
    title: 'قرارداد سفارشی و آزاد',
    category: 'عمومی',
    description: 'تنظیم قرارداد مستقل با بندهای کاملا دلخواه برای انواع پروژه‌های تخصصی و فریلنسری.',
    icon: 'FileText',
    is_active: true,
    default_clauses: []
  }
];

// Initial Seed Contracts
export const INITIAL_CONTRACTS: ContractData[] = [
  {
    id: 'ctr-001',
    reference_no: 'PMN-1405-849201',
    template_slug: 'logo-design',
    template_title: 'قرارداد طراحی لوگو',
    title: 'طراحی نشان تجاری و مونوگرام پلتفرم مالی پیمان',
    status: 'waiting_for_final_approval',
    parties: {
      first_party: {
        name: 'سروش کاویانی (طراح)',
        national_id: '0041231836',
        phone: '09121234567',
        role_title: 'طراح',
        is_verified: true,
        has_signed: true,
        signed_at: '۱۴۰۵/۰۹/۱۲',
      },
      second_party: {
        name: 'امیررضا ابراهیمی (کارفرما)',
        national_id: '0010928374',
        phone: '09129876543',
        role_title: 'کارفرما',
        is_verified: true,
        has_signed: false,
      }
    },
    project: {
      title: 'طراحی نشان تجاری پلتفرم مالی پیمان',
      scope_of_work: 'ارائه ۳ اتود مفهومی برای نشانه تصویری، انتخاب و توسعه ۱ اتود نهایی و ارائه کتابچه راهنمای رنگ و فونت همراه فایل‌های وکتور.',
      deliverables: ['فایل برداری AI', 'فایل برداری SVG', 'فایل PNG با رزولوشن بالا', 'خروجی PDF استاندار چاپی'],
      start_date: '۱۴۰۵/۰۹/۱۵',
      delivery_days: 14,
      revision_stages: 3,
    },
    financial: {
      total_amount: 18000000,
      schedule_type: '50_50',
      schedule_description: '۵۰٪ پیش‌پرداخت (۹,۰۰۰,۰۰۰ تومان) و ۵۰٪ همزمان با تحویل نهایی فایل‌های وکتور (۹,۰۰۰,۰۰۰ تومان)',
      initial_payment_percent: 50,
      currency: 'تومان',
    },
    rights: {
      ip_transfer_type: 'full_after_settlement',
      portfolio_permission: 'allowed',
      dispute_resolution: 'arbitration_guild',
    },
    clauses: INITIAL_TEMPLATES[0].default_clauses.map((c, i) => ({
      ...c,
      id: `cls-001-${i + 1}`,
    })),
    created_at: '۱۴۰۵/۰۹/۱۰',
    updated_at: '۱۴۰۵/۰۹/۱۲',
    version: 1,
    document_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    first_party_signature: {
      signer_id: 'usr-9281-peymano-creator',
      signer_name: 'سروش کاویانی',
      party_role: 'party_one',
      signature_hash: 'a9f24b8921dc87e2938471bcefa8102938471bcefa8102',
      consent_statement: 'اینجانب سروش کاویانی تمامی بندهای این قرارداد را مطالعه نموده و متعهد به اجرای آن می‌باشم.',
      signed_at: '۱۴۰۵/۰۹/۱۲ ۱۰:۳۰',
      document_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    },
    invitation_token: 'pmn_invite_demo_token_849201',
    invitation_status: 'active'
  },
  {
    id: 'ctr-002',
    reference_no: 'PMN-1405-391024',
    template_slug: 'brand-identity',
    template_title: 'قرارداد طراحی هویت بصری',
    title: 'توسعه برند و هویت بصری هلدینگ بین‌المللی رایا',
    status: 'completed',
    parties: {
      first_party: {
        name: 'سروش کاویانی (طراح)',
        national_id: '0041231836',
        phone: '09121234567',
        role_title: 'طراح',
        is_verified: true,
        has_signed: true,
        signed_at: '۱۴۰۵/۰۸/۲۰',
      },
      second_party: {
        name: 'مهندس کامران رستمی',
        national_id: '0071829304',
        phone: '09123334455',
        role_title: 'کارفرما',
        is_verified: true,
        has_signed: true,
        signed_at: '۱۴۰۵/۰۸/۲۱',
      }
    },
    project: {
      title: 'تدوین هویت بصری جامع و استایل‌گاید سازمانی رایا',
      scope_of_work: 'طراحی لوگوتایپ، پالت رنگ، هویت سازمانی، اقلام ست اداری، پوشش کارکنان و تمپلیت شبکه‌های اجتماعی.',
      deliverables: ['دفترچه راهنمای برند PDF', 'فایل‌های منبع AI و PSD', 'پکیج فونت‌های سازمانی'],
      start_date: '۱۴۰۵/۰۸/۰۱',
      delivery_days: 30,
      revision_stages: 4,
    },
    financial: {
      total_amount: 45000000,
      schedule_type: '30_30_40',
      schedule_description: '۳۰٪ پیش‌پرداخت، ۳۰٪ پس از تایید هویت کلی و ۴۰٪ هنگام تحویل برندبوک نهایی',
      initial_payment_percent: 30,
      currency: 'تومان',
    },
    rights: {
      ip_transfer_type: 'full_after_settlement',
      portfolio_permission: 'after_publish',
      dispute_resolution: 'arbitration_guild',
    },
    clauses: INITIAL_TEMPLATES[0].default_clauses.map((c, i) => ({
      ...c,
      id: `cls-002-${i + 1}`,
    })),
    created_at: '۱۴۰۵/۰۸/۰۱',
    updated_at: '۱۴۰۵/۰۸/۲۱',
    version: 1,
    document_hash: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
    first_party_signature: {
      signer_id: 'usr-9281-peymano-creator',
      signer_name: 'سروش کاویانی',
      party_role: 'party_one',
      signature_hash: 'f8b2c129e81b2390a4c21980312d8a',
      consent_statement: 'تایید قطعی قرارداد هویت بصری رایا با آگاهی کامل از الزامات.',
      signed_at: '۱۴۰۵/۰۸/۲۰ ۱۲:۱۵',
      document_hash: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
    },
    second_party_signature: {
      signer_id: 'usr-kamran-rostami',
      signer_name: 'کامران رستمی',
      party_role: 'party_two',
      signature_hash: 'd41d8cd98f00b204e9800998ecf8427e',
      consent_statement: 'تایید و پذیرش مفاد قرارداد توسط کارفرما.',
      signed_at: '۱۴۰۵/۰۸/۲۱ ۱۶:۴۰',
      document_hash: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
    }
  },
  {
    id: 'ctr-003',
    reference_no: 'PMN-1405-119284',
    template_slug: 'ui-ux-design',
    template_title: 'قرارداد طراحی رابط کاربری (UI/UX)',
    title: 'طراحی اپلیکیشن موبایل خدمات درمانی نبض',
    status: 'waiting_for_identity_verification',
    parties: {
      first_party: {
        name: 'سروش کاویانی (طراح)',
        national_id: '0041231836',
        phone: '09121234567',
        role_title: 'طراح محصول',
        is_verified: true,
        has_signed: false,
      },
      second_party: {
        name: 'دکتر مریم دانشور (مدیرعامل)',
        national_id: '1289472610',
        phone: '09132228899',
        role_title: 'کارفرما',
        is_verified: false,
        has_signed: false,
      }
    },
    project: {
      title: 'طراحی ۲۵ صفحه رابط کاربری و دیزاین سیستم فیگما اپ نبض',
      scope_of_work: 'پژوهش کاربران، طراحی وایرفریم‌های تعاملی، سیستم دیزاین یکپارچه و تحویل فایل قابل اجرا در فیگما.',
      deliverables: ['فایل پروژه فیگما', 'کتابخانه کامپوننت‌ها', 'پروتوتایپ تعاملی'],
      start_date: '۱۴۰۵/۰۹/۲۰',
      delivery_days: 25,
      revision_stages: 2,
    },
    financial: {
      total_amount: 32000000,
      schedule_type: '50_50',
      schedule_description: '۵۰٪ پیش‌پرداخت و ۵۰٪ پس از تحویل پروتوتایپ کامل',
      initial_payment_percent: 50,
      currency: 'تومان',
    },
    rights: {
      ip_transfer_type: 'full_after_settlement',
      portfolio_permission: 'allowed',
      dispute_resolution: 'arbitration_guild',
    },
    clauses: INITIAL_TEMPLATES[0].default_clauses.map((c, i) => ({
      ...c,
      id: `cls-003-${i + 1}`,
    })),
    created_at: '۱۴۰۵/۰۹/۱۴',
    updated_at: '۱۴۰۵/۰۹/۱۴',
    version: 1,
  }
];

// Initial Verification Requests for Admin Panel
export const INITIAL_VERIFICATIONS: VerificationRequest[] = [
  {
    id: 'vrf-001',
    reference_id: 'VRF-1405-7721',
    user_id: 'usr-9281-peymano-creator',
    user_name: 'سروش کاویانی',
    user_email: 'designer@peymano.ir',
    contract_id: 'ctr-001',
    contract_title: 'طراحی نشان تجاری و مونوگرام پلتفرم مالی پیمان',
    status: 'approved',
    challenge_phrase: 'اینجانب سروش کاویانی با آگاهی کامل از شرایط پیمان، مفاد قرارداد پیمانو را تأیید می‌کنم. کد امنیت: 88412',
    created_at: '۱۴۰۵/۰۹/۱۰ ۱۴:۲۰',
    reviewed_at: '۱۴۰۵/۰۹/۱۱ ۰۹:۱۵',
    reviewer_name: 'کارشناس ارشد احراز هویت',
    reviewer_notes: 'تصویر کارت ملی و ویدیوی شخصی کاربر به طور کامل با مشخصات ثبت‌شده مطابقت دارد و تایید شد.',
    document_front_url: './brand/logo-orange.png',
  },
  {
    id: 'vrf-002',
    reference_id: 'VRF-1405-8834',
    user_id: 'usr-amir-ebrahimi',
    user_name: 'امیررضا ابراهیمی',
    user_email: 'amir.ebrahimi@techfirm.ir',
    contract_id: 'ctr-001',
    contract_title: 'طراحی نشان تجاری و مونوگرام پلتفرم مالی پیمان',
    status: 'under_review',
    challenge_phrase: 'اینجانب امیررضا ابراهیمی متعهد به اجرای تعهدات مالی و حقوقی خود در قرارداد پیمانو می‌باشم. کد امنیت: 39182',
    created_at: '۱۴۰۵/۰۹/۱۲ ۱۱:۴۵',
    document_front_url: './brand/logo-white.png',
  },
  {
    id: 'vrf-003',
    reference_id: 'VRF-1405-9921',
    user_id: 'usr-maryam-daneshvar',
    user_name: 'دکتر مریم دانشور',
    user_email: 'dr.daneshvar@nabzhealth.com',
    contract_id: 'ctr-003',
    contract_title: 'طراحی اپلیکیشن موبایل خدمات درمانی نبض',
    status: 'submitted',
    challenge_phrase: 'اینجانب مریم دانشور صحت مشخصات هویتی و حقوقی خود را در سامانه پیمانو تأیید می‌نمایم. کد امنیت: 55410',
    created_at: '۱۴۰۵/۰۹/۱۴ ۱۶:۳۰',
    document_front_url: './brand/logo-dark.png',
  }
];

// Initial Notifications
export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    user_id: 'usr-9281-peymano-creator',
    title: 'احراز هویت شما تأیید شد',
    message: 'درخواست احراز هویت شما برای قرارداد شماره PMN-1405-849201 توسط کارشناسان پیمانو با موفقیت تایید شد. اکنون می‌توانید طرف دوم را دعوت نمایید.',
    category: 'verification',
    related_id: 'ctr-001',
    is_read: false,
    created_at: '۱۰ دقیقه پیش',
  },
  {
    id: 'notif-2',
    user_id: 'usr-9281-peymano-creator',
    title: 'طرف دوم قرارداد ثبت‌نام کرد',
    message: 'آقای امیررضا ابراهیمی دعوتنامه قرارداد طراحی لوگو را پذیرفته و مدارک هویتی خود را ارسال نمود.',
    category: 'invitation',
    related_id: 'ctr-001',
    is_read: false,
    created_at: '۲ ساعت پیش',
  },
  {
    id: 'notif-3',
    user_id: 'usr-9281-peymano-creator',
    title: 'قرارداد هلدینگ رایا نهایی شد',
    message: 'قرارداد توسعه هویت بصری رایا به شماره PMN-1405-391024 توسط هر دو طرف به صورت الکترونیک تایید و نسخه نهایی آرشیو شد.',
    category: 'contract',
    related_id: 'ctr-002',
    is_read: true,
    created_at: 'دیروز',
  }
];

// Local Storage Helper Service
export class LocalStorageService {
  static getContracts(): ContractData[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CONTRACTS);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error('Failed to read contracts from localStorage', e);
    }
    this.saveContracts(INITIAL_CONTRACTS);
    return INITIAL_CONTRACTS;
  }

  static saveContracts(contracts: ContractData[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CONTRACTS, JSON.stringify(contracts));
    } catch (e) {
      console.error('Failed to save contracts to localStorage', e);
    }
  }

  static getContractById(id: string): ContractData | undefined {
    const contracts = this.getContracts();
    return contracts.find((c) => c.id === id);
  }

  static saveOrUpdateContract(contract: ContractData): ContractData {
    const contracts = this.getContracts();
    const index = contracts.findIndex((c) => c.id === contract.id);
    if (index >= 0) {
      contracts[index] = { ...contract, updated_at: new Date().toLocaleDateString('fa-IR') };
    } else {
      contracts.unshift(contract);
    }
    this.saveContracts(contracts);
    return contract;
  }

  static getVerifications(): VerificationRequest[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.VERIFICATIONS);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error('Failed to read verifications', e);
    }
    this.saveVerifications(INITIAL_VERIFICATIONS);
    return INITIAL_VERIFICATIONS;
  }

  static saveVerifications(requests: VerificationRequest[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.VERIFICATIONS, JSON.stringify(requests));
    } catch (e) {
      console.error('Failed to save verifications', e);
    }
  }

  static updateVerificationStatus(
    id: string,
    status: VerificationRequest['status'],
    notes?: string,
    rejectionReason?: string
  ): VerificationRequest | null {
    const requests = this.getVerifications();
    const req = requests.find((r) => r.id === id);
    if (!req) return null;

    req.status = status;
    req.reviewed_at = new Date().toLocaleString('fa-IR');
    req.reviewer_notes = notes || req.reviewer_notes;
    req.rejection_reason = rejectionReason || req.rejection_reason;
    req.reviewer_name = 'کارشناس رسمی احراز هویت پیمانو';

    this.saveVerifications(requests);

    // If associated with a contract, update contract status accordingly
    if (req.contract_id) {
      const contract = this.getContractById(req.contract_id);
      if (contract) {
        if (status === 'approved') {
          // If first party approved, transition to waiting_for_second_party
          if (contract.parties.first_party.national_id) {
            contract.parties.first_party.is_verified = true;
          }
          if (contract.status === 'waiting_for_identity_verification' || contract.status === 'under_administrator_review') {
            contract.status = 'waiting_for_second_party';
            if (!contract.invitation_token) {
              contract.invitation_token = generateInvitationToken();
              contract.invitation_status = 'active';
            }
          }
        } else if (status === 'rejected') {
          contract.status = 'rejected';
        }
        this.saveOrUpdateContract(contract);
      }
    }

    return req;
  }

  static getNotifications(): NotificationItem[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error('Failed to read notifications', e);
    }
    this.saveNotifications(INITIAL_NOTIFICATIONS);
    return INITIAL_NOTIFICATIONS;
  }

  static saveNotifications(notifications: NotificationItem[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
    } catch (e) {
      console.error('Failed to save notifications', e);
    }
  }

  static addNotification(item: Omit<NotificationItem, 'id' | 'created_at'>): NotificationItem {
    const notifications = this.getNotifications();
    const newNotif: NotificationItem = {
      ...item,
      id: generateUUID(),
      created_at: 'همین الان',
    };
    notifications.unshift(newNotif);
    this.saveNotifications(notifications);
    return newNotif;
  }

  static getCurrentUser(): UserProfile {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USER);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error('Failed to read user', e);
    }
    this.saveCurrentUser(INITIAL_USER);
    return INITIAL_USER;
  }

  static saveCurrentUser(user: UserProfile): void {
    try {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } catch (e) {
      console.error('Failed to save user', e);
    }
  }

  static getIdentityProfile(): IdentityProfile {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.IDENTITY);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error('Failed to read identity', e);
    }
    this.saveIdentityProfile(INITIAL_IDENTITY);
    return INITIAL_IDENTITY;
  }

  static saveIdentityProfile(profile: IdentityProfile): void {
    try {
      localStorage.setItem(STORAGE_KEYS.IDENTITY, JSON.stringify(profile));
    } catch (e) {
      console.error('Failed to save identity profile', e);
    }
  }

  static getTemplates(): ContractTemplate[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TEMPLATES);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error('Failed to read templates', e);
    }
    this.saveTemplates(INITIAL_TEMPLATES);
    return INITIAL_TEMPLATES;
  }

  static saveTemplates(templates: ContractTemplate[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(templates));
    } catch (e) {
      console.error('Failed to save templates', e);
    }
  }
}
