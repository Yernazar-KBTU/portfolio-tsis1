export const locales = ['en', 'ru', 'kk'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

// Language names are shown in their own language, regardless of the current locale.
export const localeMeta = {
  en: { label: 'EN', name: 'English', htmlLang: 'en' },
  kk: { label: 'KZ', name: 'Қазақша', htmlLang: 'kk' },
  ru: { label: 'RU', name: 'Русский', htmlLang: 'ru' }
} as const;
