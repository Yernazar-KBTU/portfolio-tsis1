// Enabled languages. To add Kazakh or Russian: create src/i18n/kk.ts (or ru.ts) with the same
// keys as en.ts, register it in src/i18n/index.ts, and add the code here. Nothing else changes.
export const locales = ['en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

// Labels and html lang codes for every language the site may support.
export const localeMeta = {
  en: { label: 'EN', name: 'English', htmlLang: 'en' },
  kk: { label: 'KZ', name: 'Қазақша', htmlLang: 'kk' },
  ru: { label: 'RU', name: 'Русский', htmlLang: 'ru' }
} as const;
