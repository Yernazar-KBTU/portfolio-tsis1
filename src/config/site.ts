// Language-independent settings. Text lives in src/i18n/<locale>.ts, never here.

// Public URL of the deployed site (InfinityFree, decision D21). Used for canonical, og:url and the
// absolute hreflang alternates; empty would render relative alternates and no canonical.
export const siteUrl = 'https://yernazar.freedev.app';

export type SocialId = 'github' | 'linkedin' | 'telegram' | 'instagram';

export interface SocialLink {
  id: SocialId;
  /** Shown text, e.g. the handle. Same in every language. */
  handle: string;
  /** Empty string = not shown anywhere on the site (no dead icons). */
  url: string;
}

// Order on the site: e-mail (below) first, then these entries in this order.
export const socials: SocialLink[] = [
  { id: 'linkedin', handle: 'Yernazar Altynbekov', url: 'https://www.linkedin.com/in/yernazar-altynbekov-20b71b3a1' },
  { id: 'github', handle: 'Yernazar-KBTU', url: 'https://github.com/Yernazar-KBTU' },
  { id: 'telegram', handle: '', url: '' },
  { id: 'instagram', handle: '@e.haitani', url: 'https://www.instagram.com/e.haitani/' }
];

export const activeSocials = socials.filter((s) => s.url.trim() !== '');

// Contact e-mail, split in two parts so the address never appears whole in the built HTML or JS
// (it is joined in the browser on the first interaction; without JS it is shown as "user [at] domain").
// Both empty = no e-mail row, no e-mail icon and no contact form on the site.
export const email = { user: 'y_altynbekov', domain: 'kbtu.kz' };
export const hasEmail = email.user !== '' && email.domain !== '';

// Contact form (decision D13): Web3Forms delivers the message to the e-mail above.
// accessKey: get it at https://web3forms.com by entering the e-mail address, then paste it here.
// The key is public by design (it can only send mail to the owner's mailbox).
// Empty = the form is not rendered (the e-mail row stays).
export const contactForm = {
  accessKey: '',
  endpoint: 'https://api.web3forms.com/submit',
  privacyUrl: 'https://web3forms.com/privacy'
};
// Tests only: the Playwright suite builds a second copy of the site with a fake key
// (CONTACT_FORM_TEST_KEY) to test the form; fetch is mocked there, nothing is sent.
const nodeEnv = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
const testKey = nodeEnv?.CONTACT_FORM_TEST_KEY ?? '';
export const formAccessKey = contactForm.accessKey.trim() || testKey;
export const hasForm = hasEmail && formAccessKey !== '';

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

// Icon names resolved by Icon.astro. Labels are keyed by the same IDs in the dictionaries.
export const techStackIcons = {
  typescript: ['typescript'],
  javascript: ['javascript'],
  react: ['react'],
  python: ['python'],
  cplusplus: ['cplusplus'],
  web: ['html5', 'css'],
  git: ['git', 'github'],
  wordpress: ['wordpress'],
  webflow: ['webflow']
} as const;

export const aiToolIcons = { claude: 'claude', chatgpt: 'message-circle' } as const;
export const spokenLanguageCodes = ['KZ', 'RU', 'EN'] as const;
export const setupImage = { src: '/images/what-i-use-devices.webp', width: 960, height: 720 };

// Project screenshots (decision D12). `image` is the path without extension: the files are
// <image>.webp/.jpg (1200x750, hover preview) and <image>-600 / -960 .webp/.jpg (inline thumbnail srcset).
// The screenshot fills the preview card and the thumbnail edge to edge (no frame, no tile colour).
// A project without an entry shows no image.
// Sources and licences: docs/content-sources.md, "Project screenshots".
export interface ProjectPreview {
  image: string;
}
export const projectPreviews: Record<string, ProjectPreview> = {
  voronix: { image: '/images/projects/voronix' },
  voronixAi: { image: '/images/projects/voronixAi' },
  voronixModel: { image: '/images/projects/voronixModel' },
  ritm: { image: '/images/projects/ritm' },
  smartCampus: { image: '/images/projects/smartCampus' }
};
