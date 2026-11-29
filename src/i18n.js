import en from './locales/en.js?object-complete';
import fr from './locales/fr.js?object-complete';
import de from './locales/de.js?object-complete';
import es from './locales/es.js?object-complete';
import it from './locales/it.js?object-complete';
import pt from './locales/pt.js?object-complete';
import nl from './locales/nl.js?object-complete';
import sv from './locales/sv.js?object-complete';
import id from './locales/id.js?object-complete';
import ms from './locales/ms.js?object-complete';
import he from './locales/he.js?object-complete';
import tr from './locales/tr.js?object-complete';
import da from './locales/da.js?object-complete';
import nb from './locales/nb.js?object-complete';
import fi from './locales/fi.js?object-complete';
import hr from './locales/hr.js?object-complete';
import sl from './locales/sl.js?object-complete';
import ca from './locales/ca.js?object-complete';

const locales = { en, fr, de, es, it, pt, nl, sv, id, ms, he, tr, da, nb, fi, hr, sl, ca };
// Fetch the extra dictionaries only when their language is selected.
const extraLanguages = {
  th: { name: 'ไทย', load: () => import('./locales/th.js?object-complete') },
  vi: { name: 'Tiếng Việt', load: () => import('./locales/vi.js?object-complete') },
  ja: { name: '日本語', load: () => import('./locales/ja.js?object-complete') },
  ko: { name: '한국어', load: () => import('./locales/ko.js?object-complete') },
};
export const languages = Object.entries({ ...locales, ...extraLanguages }).map(([code, { name }]) => ({ code, name }));

const supported = code => Object.hasOwn(locales, code) || Object.hasOwn(extraLanguages, code);
export async function loadLanguage(code) {
  if (Object.hasOwn(extraLanguages, code) && !Object.hasOwn(locales, code)) {
    locales[code] = (await extraLanguages[code].load()).default;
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
