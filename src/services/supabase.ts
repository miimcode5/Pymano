import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export async function checkSupabaseConnection(): Promise<{
  connected: boolean;
  message: string;
}> {
  if (!isSupabaseConfigured) {
    return {
      connected: false,
      message: 'تنظیمات متغیرهای محیطی Supabase ثبت نشده است؛ سامانه در حالت محلی ایمن (Local Secure Mode) اجرا می‌شود.',
    };
  }

  try {
    const { error } = await supabase!.from('contract_templates').select('count', { count: 'exact', head: true });
    if (error) throw error;
    return {
      connected: true,
      message: 'اتصال به پایگاه‌داده Supabase فعال و پایدار است.',
    };
  } catch (err: any) {
    return {
      connected: false,
      message: `خطا در برقراری ارتباط با Supabase: ${err.message || 'عدم دسترسی'}`,
    };
  }
}
