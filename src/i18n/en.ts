// English content. Every visible string, alt text, meta tag and validation message of the site.
// Facts come only from about/about_me.md (see ../../docs/content-sources.md for the mapping).
// A new language file must have exactly the same keys (checked by tests/i18n.spec.ts).

export const en = {
  meta: {
    title: 'Yernazar Altynbekov (Kirishima) · Information Systems student at KBTU',
    description:
      '3rd-year Information Systems student at KBTU in Almaty. I build websites that help students prepare for exams, and AI products.',
    privacyTitle: 'Privacy · Yernazar Altynbekov',
    privacyDescription: 'What this personal website collects, what the contact form sends and how to contact its author.',
    notFoundTitle: 'Page not found · Yernazar Altynbekov',
    notFoundDescription: 'This page does not exist on Yernazar Altynbekov’s website.'
  },
  a11y: {
    skip: 'Skip to content',
    newTab: '(opens in a new tab)',
    navLabel: 'Sections',
    languageLabel: 'Language',
    profileLabel: 'Profile card',
    socialLabel: 'Profiles'
  },
  nav: {
    home: 'Home',
    teaching: 'Teaching',
    projects: 'Projects',
    education: 'Education',
    skills: 'Skills',
    contact: 'Contact'
  },
  profile: {
    name: 'Yernazar Altynbekov',
    initials: 'YA',
    photoAlt: 'Yernazar Altynbekov',
    nickname: 'aka Kirishima',
    mbti: 'ENTJ-T',
    mbtiTitle: 'Personality type (MBTI): ENTJ-T',
    bio: 'Information Systems student at KBTU, Almaty. From Ust-Kamenogorsk.'
  },
  hero: {
    srName: 'Yernazar Altynbekov,',
    titleLine1: 'Sleep?',
    titleLine2: 'Not found (404)',
    lead: '3rd-year Information Systems student at KBTU. I build websites that help students prepare for exams, and AI products.',
    statsLabel: 'In numbers',
    stats: ['Students prepared online', 'Failed the Statistics final', 'Exam-prep websites'],
    cards: [
      { title: 'Exam-prep websites & tutoring', action: 'Go to Teaching' },
      { title: 'VoroniX: AI CRM projects', action: 'Go to Projects' }
    ]
  },
  about: {
    titleLine1: 'About',
    titleLine2: 'Me',
    paragraphs: [
      'I’m from Ust-Kamenogorsk (Oskemen) and now study Information Systems at the Kazakh-British Technical University in Almaty, where I’m in my 3rd year.',
      'Many students at KBTU know me by my name or as Kirishima, because I make exam-preparation websites for different subjects.',
      'I learn new things by myself and try them in practice: I start different kinds of startups, build AI products and pick up new technologies on my own.'
    ],
    facts: [
      { term: 'From', value: 'Ust-Kamenogorsk, Kazakhstan' },
      { term: 'Now', value: 'Almaty, Kazakhstan' },
      { term: 'Study', value: 'KBTU, 2024 – 2028' },
      { term: 'Languages', value: 'Kazakh, Russian, English (B2)' }
    ]
  },
  teaching: {
    titleLine1: 'Helping',
    titleLine2: 'Students',
    intro:
      'I create websites that help students prepare for exams in different subjects: Statistics, Web Development and Object-Oriented Programming.',
    proof: {
      kicker: 'Statistics final',
      leftValue: '24',
      leftLabel: 'students prepared online',
      rightValue: '0',
      rightLabel: 'failed the final exam',
      text: 'I made an exam-preparation website for the course and prepared 24 students in one 4-hour online session. None of them failed the final exam.',
      duration: '4-hour online session'
    },
    rows: [
      { title: 'Statistics', text: 'Exam-preparation website and a 4-hour online session for 24 students.', meta: 'Website + session' },
      { title: 'Web Development', text: 'Exam-preparation website for the course.', meta: 'Website' },
      { title: 'Object-Oriented Programming and Design', text: 'Exam-preparation website for the course.', meta: 'Website' }
    ]
  },
  projects: {
    titleLine1: 'Selected',
    titleLine2: 'Projects',
    familyLabel: 'VoroniX family',
    otherLabel: 'Other projects',
    linkLabel: 'Open on GitHub:',
    view: 'View',
    items: [
      {
        key: 'voronix',
        shotAlt: 'VoroniX landing page: “Your business, in flow.” above the live preview of a booking chat',
        name: 'VoroniX',
        kind: 'AI CRM for appointment businesses',
        text: 'For salons, barbershops and clinics. Clients write in Telegram, WhatsApp or Instagram; the AI answers only from the CRM data, books the visit, sends a prepayment link and moves the deal through the funnel. Many businesses on one server, each with its own data, time zone and currency.',
        stack: 'TypeScript'
      },
      {
        key: 'voronixAi',
        shotAlt: 'VoroniX.ai landing page: “Every client message, answered in seconds”',
        name: 'VoroniX.ai',
        kind: 'Support and sales assistant',
        text: 'An assistant for the VoroniX CRM, built step by step on top of an LLM API: from a plain LLM token to an own AI agent.',
        stack: 'TypeScript'
      },
      {
        key: 'voronixModel',
        shotAlt: 'VoroniX AI home page: the trained model’s strongest links from words to intents, and the Try it box',
        name: 'VoroniX AI',
        kind: 'Own small intent model',
        text: 'Reads a client message in Russian, Kazakh or English and returns the intent (greeting, price, booking, cancel, complaint) and the language. No paid AI service.',
        stack: 'TypeScript'
      },
      {
        key: 'ritm',
        shotAlt: 'Ritm planner, Today screen with an empty schedule',
        name: 'Ritm',
        kind: 'Personal weekly planner',
        text: 'A black-and-white planner: classes, self-study, gym and travel in one weekly schedule. Travel time to the university is calculated, with a margin at rush hour.',
        stack: 'JavaScript'
      },
      {
        key: 'smartCampus',
        shotAlt: 'Smart Campus Room Availability Checker: room, start and end time form',
        name: 'Smart Campus Room Availability Checker',
        kind: 'Course project',
        text: 'Checks if a campus room is free for a time slot. Done with a team Git workflow and code review.',
        stack: 'TypeScript, React'
      }
    ]
  },
  education: {
    titleLine1: 'Education',
    titleLine2: 'Path',
    items: [
      {
        place: 'Kazakh-British Technical University (KBTU)',
        title: 'Information Systems · 3rd year',
        text: 'School of Information Systems, Almaty. Now in my 3rd year (2026 – 2027).',
        meta: '2024 – 2028 (expected)'
      },
      {
        place: 'Secondary school No. 35, Ust-Kamenogorsk',
        title: 'Graduated with honours',
        text: 'From the pre-school class to grade 11. Favourite subjects: mathematics, physics, computer science and English, which I also studied in extra courses. I often took part in mathematics competitions.',
        meta: 'Certificate with distinction'
      }
    ]
  },
  subjects: {
    titleLine1: 'Completed',
    titleLine2: 'Subjects',
    highlightLabel: 'Highlighted',
    highlights: [
      { name: 'Statistics', text: 'Made an exam-preparation website and prepared 24 students; none failed the final.' },
      { name: 'Web Development', text: 'Made an exam-preparation website for the course.' },
      { name: 'Object-Oriented Programming and Design', text: 'Made an exam-preparation website for the course.' }
    ],
    otherLabel: 'Also completed',
    others: [
      'Programming Principles I',
      'Programming Principles II',
      'Linear Algebra for Engineers',
      'Information and Communication Technologies',
      'Discrete Structures',
      'Computer Systems Architecture',
      'Databases',
      'Algorithms and Data Structures',
      'Introduction to Machine Learning'
    ],
    current: { name: 'Software Engineering', note: 'Now, fall 2026 · this website is my TSIS for it' }
  },
  skills: {
    titleLine1: 'Skills &',
    titleLine2: 'Languages',
    intro: 'I learn new things by myself and try them in practice.',
    items: [
      { mono: 'Py', name: 'Python', note: 'Since school' },
      { mono: 'C++', name: 'C++', note: 'Programming' },
      { mono: 'JS', name: 'JavaScript', note: 'Websites, Ritm' },
      { mono: 'TS', name: 'TypeScript', note: 'VoroniX, Smart Campus' },
      { mono: '</>', name: 'HTML & CSS', note: 'Base of my websites' },
      { mono: 'Re', name: 'React', note: 'Smart Campus' },
      { mono: 'WP', name: 'WordPress', note: 'No-code / CMS' },
      { mono: 'Wf', name: 'Webflow', note: 'No-code / CMS' },
      { mono: 'Git', name: 'Git & GitHub', note: 'All my repositories' },
      { mono: 'AI', name: 'Own AI agents', note: 'From an LLM API key to an agent' },
      { mono: 'DL', name: 'Deep learning', note: 'Basics, still learning' },
      { mono: 'Ag', name: 'AI coding agents', note: 'Workspaces, rules, own skills' },
      { mono: 'Vd', name: 'Video editing', note: 'Alight Motion, CapCut' }
    ],
    languagesLabel: 'Languages',
    languages: [
      { name: 'Kazakh', level: 'Native' },
      { name: 'Russian', level: 'Native' },
      { name: 'English', level: 'B2 · preparing for IELTS' }
    ]
  },
  beyond: {
    titleLine1: 'Beyond',
    titleLine2: 'Code',
    gymLabel: 'Gym',
    gym: [
      { value: '25', label: 'pull-ups' },
      { value: '6', label: 'bar muscle-ups' },
      { value: '+12 kg × 12', label: 'weighted pull-ups' },
      { value: '100', label: 'push-ups in one set' }
    ],
    rows: [
      { title: 'Startups', text: 'I start different kinds of startups and try new things.', meta: 'VoroniX and others' },
      { title: 'Learning on my own', text: 'I learn new technologies by myself, also with YouTube for self-development.', meta: 'Self-learning' },
      { title: 'Sports in school', text: 'Judo and dance, a few months each during my school years.', meta: 'School years' }
    ],
    interestsLabel: 'Also',
    interests: ['Films and series', 'Drawing', 'Books', 'YouTube for self-development']
  },
  milestones: {
    titleLine1: 'Milestones',
    titleLine2: '& Plans',
    achievementsLabel: 'Achievements',
    achievements: [
      { title: 'Graduated school with honours', text: 'Secondary school No. 35, Ust-Kamenogorsk: certificate with distinction.', meta: 'School' },
      { title: '24 students prepared, 0 failed', text: 'Prepared 24 students online for the Statistics final in one 4-hour session; none failed.', meta: 'KBTU' }
    ],
    activitiesLabel: 'Activities',
    activities: [
      { title: 'Exam-prep websites and online sessions', text: 'Websites and online preparation for other students.', meta: 'Author, tutor' },
      { title: 'Own startups', text: 'VoroniX and other ideas I try in practice.', meta: 'Founder, developer' },
      {
        title: 'Website for my own English-language school',
        text: 'I worked on the website of my own English-language school, built with WordPress and Webflow.',
        meta: 'WordPress, Webflow · 1st–2nd year at KBTU'
      }
    ],
    plansLabel: 'Plans',
    plans: [
      { title: 'Preparing for IELTS', text: 'Working on my English exam now.', meta: 'Now' },
      { title: 'Master’s degree in the USA', text: 'Next, I plan to apply for a master’s degree in the USA.', meta: 'Next' }
    ]
  },
  contact: {
    titleLine1: 'Let’s',
    titleLine2: 'Connect',
    intro: 'Write to me by e-mail or find me on my profiles.',
    linkLabels: {
      github: 'GitHub',
      linkedin: 'LinkedIn',
      telegram: 'Telegram',
      instagram: 'Instagram'
    },
    emailLabel: 'E-mail',
    emailAt: ' [at] ',
    copy: 'Copy',
    copyLabel: 'Copy the e-mail address',
    copied: 'Copied',
    copyFailed: 'Could not copy. Please select the address and copy it.',
    privacyNote: 'This site has no cookies or tracking. The contact form sends your message to me by e-mail.',
    privacyNoteNoForm: 'This site has no cookies or tracking and does not collect any data.',
    privacyLink: 'Read the privacy statement'
  },
  form: {
    title: 'Write to me',
    nameLabel: 'Name',
    namePlaceholder: 'Your name',
    emailLabel: 'Your e-mail',
    emailPlaceholder: 'you@example.com',
    messageLabel: 'Message',
    messagePlaceholder: 'Your message',
    submit: 'Send message',
    sending: 'Sending…',
    success: 'Thanks, I’ll reply within a few days.',
    error: 'Sorry, the message could not be sent. Please write to me directly:',
    hint: 'Your message goes to my e-mail through the Web3Forms service and is used only to answer you.',
    botLabel: 'Leave this box unchecked',
    errors: {
      nameRequired: 'Please enter your name.',
      emailInvalid: 'Please enter a valid e-mail address.',
      messageShort: 'Please write at least 10 characters.',
      messageLong: 'Please keep the message under 2000 characters.'
    },
    subject: 'New message from your portfolio website',
    fromName: 'Portfolio website'
  },
  footer: {
    copyright: '© 2026 Yernazar Altynbekov',
    privacy: 'Privacy',
    credit: 'Layout inspired by the Sawad Framer template; code and content written for this site.'
  },
  privacy: {
    titleLine1: 'Privacy',
    titleLine2: 'Statement',
    updated: 'Last updated: 4 December 2026',
    sections: [
      {
        heading: 'What this site collects',
        text: 'There are no cookies, no analytics, no trackers and no accounts, and nothing is stored in your browser.'
      },
      {
        heading: 'Hosting',
        text: 'The site is hosted on InfinityFree. Like any web server, the host may keep technical logs (for example IP address and browser type) to run and protect the service. I do not use these logs.'
      },
      {
        heading: 'Links to other sites',
        text: 'Links to GitHub, LinkedIn, Instagram and other profiles open those sites; their own privacy policies apply there.'
      },
      {
        heading: 'What I publish about myself',
        text: 'Only details I am comfortable sharing: no student ID, address, phone number, grades or documents. No other people are shown on this site.'
      },
      {
        heading: 'Contact',
        text: 'To ask about this site or about your data, write to me by e-mail (the address is on the main page) or through one of my profiles.'
      }
    ],
    form: {
      heading: 'Contact form',
      items: [
        { term: 'What is sent', text: 'Your name, your e-mail address and your message, only when you press “Send message”.' },
        { term: 'Through whom', text: 'The form-to-e-mail service Web3Forms delivers the message to my mailbox. Their privacy policy applies to this delivery.' },
        { term: 'Why', text: 'Only to read and answer your message. It is not used for anything else and not shared with anyone.' },
        { term: 'How long', text: 'The message is kept in my mailbox until you ask me to delete it.' },
        { term: 'Deletion', text: 'Write to me at the e-mail address on the main page and I will delete your message.' }
      ],
      policyLink: 'Web3Forms privacy policy'
    },
    back: 'Back to the main page'
  },
  notFound: {
    code: '404',
    titleLine1: 'Page not',
    titleLine2: 'found',
    text: 'This page does not exist or was moved.',
    back: 'Back to the main page'
  },
  lang: {
    current: 'Current language'
  }
};

type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? Widen<U>[]
    : T extends object
      ? { [K in keyof T]: Widen<T[K]> }
      : T;

/** Shape every language file must follow. */
export type Dict = Widen<typeof en>;
