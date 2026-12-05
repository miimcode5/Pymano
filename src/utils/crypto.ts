// Cryptographic and Security Utilities for PEYMANO Contracts

export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function generateReferenceId(prefix: string = 'PMN'): string {
  const year = new Date().getFullYear();
  const random = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${year}-${random}`;
}

export async function generateContractHash(contractContent: any): Promise<string> {
  const jsonString = typeof contractContent === 'string' 
    ? contractContent 
    : JSON.stringify(contractContent, Object.keys(contractContent).sort());
  
  const encoder = new TextEncoder();
  const data = encoder.encode(jsonString);
  
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  
  // Fallback simple checksum if subtle crypto is unavailable
  let hash = 0;
  for (let i = 0; i < jsonString.length; i++) {
    const char = jsonString.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(16).padStart(64, '0');
}

export function generateChallengePhrase(userName?: string): { phrase: string; securityCode: string } {
  const randomCode = Math.floor(10000 + Math.random() * 90000).toString();
  const phrases = [
    `اینجانب هویت و تعهدات رسمی خود در سامانه پیمانو را تأیید نموده و صحت مندرجات این قرارداد را گواهی می‌نمایم. کد تأیید: ${randomCode}`,
    `با آگاهی کامل از شرایط و بندهای حقوقی سامانه پیمانو، متعهد به اجرای دقیق موضوع پیمان هستم. کد اعتبارسنجی: ${randomCode}`,
    `این ویدیو جهت احراز هویت اختصاصی در پلتفرم پیمانو ضبط گردیده و تمامی مسئولیت‌های قانونی آن را می‌پذیرم. کد امنیتی: ${randomCode}`
  ];
  
  const phrase = phrases[Math.floor(Math.random() * phrases.length)];
  return {
    phrase,
    securityCode: randomCode
  };
}

export function generateInvitationToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = 'pmn_';
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}
