import en from './locales/en.js?v=resume-next';

const locales = { en };
// Keep the language picker available and fetch each dictionary only when needed.
const availableLanguages = {
  fr: { name: "Français", load: () => import('./locales/fr.js?v=resume-next') },
  de: { name: "Deutsch", load: () => import('./locales/de.js?v=resume-next') },
  es: { name: "Español", load: () => import('./locales/es.js?v=resume-next') },
  it: { name: "Italiano", load: () => import('./locales/it.js?v=resume-next') },
  pt: { name: "Português", load: () => import('./locales/pt.js?v=resume-next') },
  nl: { name: "Nederlands", load: () => import('./locales/nl.js?v=resume-next') },
  sv: { name: "Svenska", load: () => import('./locales/sv.js?v=resume-next') },
  id: { name: "Bahasa Indonesia", load: () => import('./locales/id.js?v=resume-next') },
  ms: { name: "Bahasa Melayu", load: () => import('./locales/ms.js?v=resume-next') },
  he: { name: "עברית", load: () => import('./locales/he.js?v=resume-next') },
  tr: { name: "Türkçe", load: () => import('./locales/tr.js?v=resume-next') },
  da: { name: "Dansk", load: () => import('./locales/da.js?v=resume-next') },
  nb: { name: "Norsk", load: () => import('./locales/nb.js?v=resume-next') },
  fi: { name: "Suomi", load: () => import('./locales/fi.js?v=resume-next') },
  hr: { name: "Hrvatski", load: () => import('./locales/hr.js?v=resume-next') },
  sl: { name: "Slovenščina", load: () => import('./locales/sl.js?v=resume-next') },
  ca: { name: "Català", load: () => import('./locales/ca.js?v=resume-next') },
  th: { name: "ไทย", load: () => import('./locales/th.js?v=resume-next') },
  vi: { name: "Tiếng Việt", load: () => import('./locales/vi.js?v=resume-next') },
  ja: { name: "日本語", load: () => import('./locales/ja.js?v=resume-next') },
  ko: { name: "한국어", load: () => import('./locales/ko.js?v=resume-next') },
};
export const languages = Object.entries({ ...locales, ...availableLanguages }).map(([code, { name }]) => ({ code, name }));

const supported = code => Object.hasOwn(locales, code) || Object.hasOwn(availableLanguages, code);
export async function loadLanguage(code) {
  if (Object.hasOwn(availableLanguages, code) && !Object.hasOwn(locales, code)) {
    locales[code] = (await availableLanguages[code].load()).default;
  }
}

export function detectLanguage(saved, preferences) {
  if (supported(saved)) return saved;
  for (const tag of preferences) {
    const base = tag.toLowerCase().split(/[-_]/)[0];
    const code = base === 'iw' ? 'he' : base === 'in' ? 'id' : base === 'no' ? 'nb' : base;
    if (supported(code)) return code;
  }
  return 'en';
}

export function localize(code) {
  const locale = locales[code];
  const number = new Intl.NumberFormat(code, { useGrouping: false });
  // The Turkish fallback, Fredoka, provides these letters as separate bases and marks.
  const display = code === 'tr'
    ? text => text.replace(/[ĞğİŞş]/g, letter => letter.normalize('NFD'))
    : text => text;
  return {
    code,
    direction: code === 'he' ? 'rtl' : 'ltr',
    t: (key, values = {}) => display((locale.messages[key] ?? en.messages[key]).replace(/\{(\w+)\}/g, (_, name) => {
      const value = values[name];
      return typeof value === 'number' ? number.format(value) : value;
    })),
    number: value => number.format(value),
    objectName: level => display(locale.objects[level.id] ?? level.name),
    partName: name => display(locale.parts[name] ?? name),
    chapterName: id => display(locale.chapters?.[id] ?? en.chapters[id] ?? id),
  };
}
