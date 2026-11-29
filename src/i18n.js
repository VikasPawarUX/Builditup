import en from './locales/en.js?v=part-labels';

const locales = { en };
// Keep the language picker available and fetch each dictionary only when needed.
const availableLanguages = {
  fr: { name: "Français", load: () => import('./locales/fr.js?v=part-labels') },
  de: { name: "Deutsch", load: () => import('./locales/de.js?v=part-labels') },
  es: { name: "Español", load: () => import('./locales/es.js?v=part-labels') },
  it: { name: "Italiano", load: () => import('./locales/it.js?v=part-labels') },
  pt: { name: "Português", load: () => import('./locales/pt.js?v=part-labels') },
  nl: { name: "Nederlands", load: () => import('./locales/nl.js?v=part-labels') },
  sv: { name: "Svenska", load: () => import('./locales/sv.js?v=part-labels') },
  id: { name: "Bahasa Indonesia", load: () => import('./locales/id.js?v=part-labels') },
  ms: { name: "Bahasa Melayu", load: () => import('./locales/ms.js?v=part-labels') },
  he: { name: "עברית", load: () => import('./locales/he.js?v=part-labels') },
  tr: { name: "Türkçe", load: () => import('./locales/tr.js?v=part-labels') },
  da: { name: "Dansk", load: () => import('./locales/da.js?v=part-labels') },
  nb: { name: "Norsk", load: () => import('./locales/nb.js?v=part-labels') },
  fi: { name: "Suomi", load: () => import('./locales/fi.js?v=part-labels') },
  hr: { name: "Hrvatski", load: () => import('./locales/hr.js?v=part-labels') },
  sl: { name: "Slovenščina", load: () => import('./locales/sl.js?v=part-labels') },
  ca: { name: "Català", load: () => import('./locales/ca.js?v=part-labels') },
  th: { name: "ไทย", load: () => import('./locales/th.js?v=part-labels') },
  vi: { name: "Tiếng Việt", load: () => import('./locales/vi.js?v=part-labels') },
  ja: { name: "日本語", load: () => import('./locales/ja.js?v=part-labels') },
  ko: { name: "한국어", load: () => import('./locales/ko.js?v=part-labels') },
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
