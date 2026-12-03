import { en, type Dict } from './en';
import { defaultLocale, locales, localeMeta, type Locale } from './config';

// Registry of dictionaries. A new language adds one import and one entry here.
const dictionaries: Record<Locale, Dict> = { en };

export function getDict(locale: Locale): Dict {
  return dictionaries[locale] ?? dictionaries[defaultLocale];
}

export function isLocale(value: string | undefined): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

/** Path of a page in a given language, e.g. localePath('en', 'privacy/') -> '/en/privacy/'. */
export function localePath(locale: Locale, page = ''): string {
  return `/${locale}/${page}`;
}

export { locales, defaultLocale, localeMeta, type Locale, type Dict };
