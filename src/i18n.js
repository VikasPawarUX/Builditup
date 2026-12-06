import en from './locales/en.js?v=journey';

const locales = { en };
// Keep the language picker available and fetch each dictionary only when needed.
const availableLanguages = {
  fr: { name: "Français", load: () => import('./locales/fr.js?v=journey') },
  de: { name: "Deutsch", load: () => import('./locales/de.js?v=journey') },
  es: { name: "Español", load: () => import('./locales/es.js?v=journey') },
  it: { name: "Italiano", load: () => import('./locales/it.js?v=journey') },
  pt: { name: "Português", load: () => import('./locales/pt.js?v=journey') },
  nl: { name: "Nederlands", load: () => import('./locales/nl.js?v=journey') },
  sv: { name: "Svenska", load: () => import('./locales/sv.js?v=journey') },
  id: { name: "Bahasa Indonesia", load: () => import('./locales/id.js?v=journey') },
  ms: { name: "Bahasa Melayu", load: () => import('./locales/ms.js?v=journey') },
  he: { name: "עברית", load: () => import('./locales/he.js?v=journey') },
  tr: { name: "Türkçe", load: () => import('./locales/tr.js?v=journey') },
  da: { name: "Dansk", load: () => import('./locales/da.js?v=journey') },
  nb: { name: "Norsk", load: () => import('./locales/nb.js?v=journey') },
  fi: { name: "Suomi", load: () => import('./locales/fi.js?v=journey') },
  hr: { name: "Hrvatski", load: () => import('./locales/hr.js?v=journey') },
  sl: { name: "Slovenščina", load: () => import('./locales/sl.js?v=journey') },
  ca: { name: "Català", load: () => import('./locales/ca.js?v=journey') },
  th: { name: "ไทย", load: () => import('./locales/th.js?v=journey') },
  vi: { name: "Tiếng Việt", load: () => import('./locales/vi.js?v=journey') },
  ja: { name: "日本語", load: () => import('./locales/ja.js?v=journey') },
  ko: { name: "한국어", load: () => import('./locales/ko.js?v=journey') },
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
