// Language-independent settings. Text lives in src/i18n/<locale>.ts, never here.

// Public URL of the deployed site, e.g. 'https://yernazar.freedev.app'. Empty until the
// InfinityFree subdomain is chosen; canonical/og:url tags are only rendered when it is set.
export const siteUrl = '';

export type SocialId = 'github' | 'linkedin' | 'telegram' | 'instagram';

export interface SocialLink {
  id: SocialId;
  /** Shown text, e.g. the handle. Same in every language. */
  handle: string;
  /** Empty string = not shown anywhere on the site (no dead icons). */
  url: string;
}

export const socials: SocialLink[] = [
  { id: 'github', handle: 'Yernazar-KBTU', url: 'https://github.com/Yernazar-KBTU' },
  { id: 'linkedin', handle: 'Yernazar Altynbekov', url: 'https://www.linkedin.com/in/yernazar-altynbekov-20b71b3a1' },
  { id: 'telegram', handle: '', url: '' },
  { id: 'instagram', handle: '', url: '' }
];

export const activeSocials = socials.filter((s) => s.url.trim() !== '');

// Contact e-mail, split in two parts so the address never appears whole in the HTML
// (it is joined in the browser). Both empty = no e-mail and no contact form on the site.
export const email = { user: '', domain: '' };
export const hasEmail = email.user !== '' && email.domain !== '';

// Project links (language-independent). Keys match projects.items[].key in the dictionaries.
export const projectLinks: Record<string, string> = {
  voronix: 'https://github.com/Yernazar-KBTU/VoroniX',
  voronixAi: 'https://github.com/Yernazar-KBTU/VoroniX.ai',
  voronixModel: 'https://github.com/Yernazar-KBTU/VoroniX-AI',
  ritm: 'https://github.com/Yernazar-KBTU/Ritm',
  smartCampus: 'https://github.com/Yernazar-KBTU/smart-campus-room-checker'
};

// Numbers used by the count-up animation; the text around them is in the dictionaries.
export const heroStats = [24, 0, 3] as const;
