import { en, type Dict } from './en';
import { ru } from './ru';
import { kk } from './kk';
import { defaultLocale, locales, localeMeta, type Locale } from './config';

// Registry of dictionaries. A new language adds one import and one entry here.
const dictionaries: Record<Locale, Dict> = { en, ru, kk };

export function getDict(locale: Locale): Dict {
  return dictionaries[locale] ?? dictionaries[defaultLocale];
}

/** Path of a page in a given language, e.g. localePath('en', 'privacy/') -> '/en/privacy/'. */
export function localePath(locale: Locale, page = ''): string {
  return `/${locale}/${page}`;
}

export { locales, defaultLocale, localeMeta, type Locale, type Dict };
