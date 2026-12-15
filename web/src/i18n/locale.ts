/** The languages the pages are written in: English (the development language) and Japanese. */
export const LOCALES = ['en', 'ja'] as const

export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'en'

/**
 * The first of the browser's languages (`navigator.languages`, most preferred first) that is
 * Japanese or English; English when there is none. There is no switcher, like the kmp web app.
 */
export function negotiateLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const primary = language.toLowerCase().split('-')[0]
    const match = LOCALES.find((locale) => locale === primary)
    if (match) return match
  }
  return DEFAULT_LOCALE
}

let current: Locale = DEFAULT_LOCALE

/** The pages' language. */
export function currentLocale(): Locale {
  return current
}

/**
 * Sets the pages' language, before the app mounts (or a test renders), and `<html lang>`: the
 * design system requires it, and it picks the Japanese glyphs for kanji.
 */
export function setLocale(locale: Locale): void {
  current = locale
  if (typeof document !== 'undefined') document.documentElement.lang = locale
}
