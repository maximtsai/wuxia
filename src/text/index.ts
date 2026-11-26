/**
 * Player-facing text by id, in the chosen language. `t('id', values)` fills
 * `{name}` placeholders and picks plural forms by `{count}` with the
 * language's own plural rules; a missing entry falls back to English, so a
 * partial translation still runs. Languages register in `languages`; see
 * docs/localization.md for adding one.
 */
import { en } from './en.js';

export type TextKey = keyof typeof en;
type Entry = string | Partial<Record<Intl.LDMLPluralRule, string>>;
type Catalog = Partial<Record<TextKey, Entry>>;

/** Every language the game can show, by BCP 47 code. English is complete. */
export const languages: Record<string, Catalog> = { en };
export const SOURCE_LANGUAGE = 'en';

let current = SOURCE_LANGUAGE;
const pluralRules = new Map<string, Intl.PluralRules>();

/** Switches the language text comes in; an unknown code keeps English. */
export function setLanguage(code: string) {
  current = Object.hasOwn(languages, code) ? code : SOURCE_LANGUAGE;
  return current;
}
export const language = () => current;

/** The best language for the browser, among those the game has. */
export function preferredLanguage(wanted: readonly string[] = []) {
  for (const code of wanted) {
    if (Object.hasOwn(languages, code)) return code;
    const base = code.split('-')[0];
    if (Object.hasOwn(languages, base)) return base;
  }
  return SOURCE_LANGUAGE;
}

/** One entry's text: a plural form by `count`, else the plain string. */
function pick(entry: Entry, lang: string, count: unknown) {
  if (typeof entry === 'string') return entry;
  let rules = pluralRules.get(lang);
  if (!rules) pluralRules.set(lang, (rules = new Intl.PluralRules(lang)));
  return entry[rules.select(Number(count))] ?? entry.other ?? '';
}

/** Text for `key` in the current language, with `{placeholders}` filled. */
export function t(key: TextKey, values: Record<string, string | number> = {}) {
  const own = languages[current]?.[key],
    lang = own === undefined ? SOURCE_LANGUAGE : current;
  const text = pick(own ?? en[key], lang, values.count);
  return text.replace(/\{(\w+)\}/g, (whole, name: string) =>
    Object.hasOwn(values, name) ? String(values[name]) : whole,
  );
}

/** The placeholders an entry uses, in all its forms. */
const placeholders = (entry: Entry) =>
  new Set(
    (typeof entry === 'string' ? [entry] : Object.values(entry)).flatMap(
      (text) => [...(text ?? '').matchAll(/\{(\w+)\}/g)].map((m) => m[1]),
    ),
  );

/**
 * What is wrong with a translation: ids English does not have, and entries
 * whose placeholders differ from English's. Missing ids are only listed, as
 * they fall back to English.
 */
export function catalogIssues(code: string) {
  const catalog = languages[code] ?? {},
    issues: string[] = [],
    missing: string[] = [];
  for (const [key, entry] of Object.entries(catalog) as [TextKey, Entry][]) {
    if (!Object.hasOwn(en, key)) {
      issues.push(`${code}: unknown text id ${key}`);
      continue;
    }
    const want = placeholders(en[key]),
      have = placeholders(entry);
    if (want.size !== have.size || [...want].some((name) => !have.has(name)))
      issues.push(`${code}.${key}: placeholders differ from English`);
  }
  for (const key of Object.keys(en))
    if (!Object.hasOwn(catalog, key)) missing.push(key);
  return { issues, missing };
}
