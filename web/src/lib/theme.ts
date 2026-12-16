import { readonly, shallowRef } from 'vue'

// The color theme the user picked in the sidebar: System (the OS setting, the default), Light, or
// Dark. Saved in localStorage (per browser; the API keeps no preference), applied as
// `<html class="dark">`, which theme.css's dark values and Tailwind's `dark:` variant follow.
// index.html applies the saved choice before the first paint with the same rules: keep them in step.

export const THEMES = ['system', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

export const THEME_STORAGE_KEY = 'theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

function isTheme(value: unknown): value is Theme {
  return THEMES.includes(value as Theme)
}

/** The saved choice; `system` when none is saved, it is invalid, or storage cannot be read. */
export function readTheme(): Theme {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY)
    return isTheme(value) ? value : 'system'
  } catch {
    return 'system'
  }
}

function systemPrefersDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia(DARK_QUERY).matches
}

/** Whether a choice shows the dark theme now. */
export function isDark(choice: Theme): boolean {
  return choice === 'dark' || (choice === 'system' && systemPrefersDark())
}

const current = shallowRef<Theme>('system')

/** The current choice, for the switcher. */
export const theme = readonly(current)

function apply(): void {
  document.documentElement.classList.toggle('dark', isDark(current.value))
}

/** Saves and applies a choice. */
export function setTheme(choice: Theme): void {
  current.value = choice
  try {
    if (choice === 'system') localStorage.removeItem(THEME_STORAGE_KEY)
    else localStorage.setItem(THEME_STORAGE_KEY, choice)
  } catch {
    // Storage is unavailable (private browsing, blocked): the choice lasts for this page only.
  }
  apply()
}

/**
 * Applies the saved choice and keeps the page in step: with System, when the OS switches between
 * light and dark; with any choice, when another tab changes it. Returns a function that stops
 * listening (for tests).
 */
export function initTheme(): () => void {
  current.value = readTheme()
  apply()

  const media = typeof matchMedia === 'function' ? matchMedia(DARK_QUERY) : undefined
  const onSystemChange = () => {
    if (current.value === 'system') apply()
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY && event.key !== null) return
    current.value = readTheme()
    apply()
  }
  media?.addEventListener('change', onSystemChange)
  window.addEventListener('storage', onStorage)
  return () => {
    media?.removeEventListener('change', onSystemChange)
    window.removeEventListener('storage', onStorage)
  }
}
