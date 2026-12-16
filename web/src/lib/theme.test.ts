import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { initTheme, isDark, readTheme, setTheme, theme, THEME_STORAGE_KEY } from './theme'

// jsdom has no matchMedia: a fake whose answer a test can flip, telling the listeners.
function fakeMatchMedia(initiallyDark: boolean) {
  const listeners = new Set<() => void>()
  const media = {
    matches: initiallyDark,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }
  vi.stubGlobal('matchMedia', () => media)
  return {
    setDark(dark: boolean) {
      media.matches = dark
      listeners.forEach((listener) => listener())
    },
  }
}

const darkClass = () => document.documentElement.classList.contains('dark')

let stop: (() => void) | undefined

beforeEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove('dark')
})

afterEach(() => {
  stop?.()
  stop = undefined
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('readTheme', () => {
  it('is system when nothing or something invalid is saved', () => {
    expect(readTheme()).toBe('system')
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia')
    expect(readTheme()).toBe('system')
  })

  it('reads a saved choice', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    expect(readTheme()).toBe('dark')
  })

  it('is system when storage cannot be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readTheme()).toBe('system')
  })
})

describe('isDark', () => {
  it('follows the system only for system', () => {
    fakeMatchMedia(true)
    expect(isDark('system')).toBe(true)
    expect(isDark('light')).toBe(false)
    expect(isDark('dark')).toBe(true)
  })
})

describe('initTheme and setTheme', () => {
  it('applies the saved choice', () => {
    fakeMatchMedia(false)
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')

    stop = initTheme()

    expect(theme.value).toBe('dark')
    expect(darkClass()).toBe(true)
  })

  it('saves a choice and forgets it for system', () => {
    fakeMatchMedia(false)
    stop = initTheme()

    setTheme('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(darkClass()).toBe(true)

    setTheme('system')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
    expect(darkClass()).toBe(false)
  })

  it('still applies a choice when storage cannot be written', () => {
    fakeMatchMedia(false)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    stop = initTheme()

    setTheme('dark')

    expect(theme.value).toBe('dark')
    expect(darkClass()).toBe(true)
  })

  it('follows the system switching, with system only', () => {
    const system = fakeMatchMedia(false)
    stop = initTheme()

    system.setDark(true)
    expect(darkClass()).toBe(true)

    setTheme('light')
    system.setDark(true)
    expect(darkClass()).toBe(false)
  })

  it('follows a change made in another tab', () => {
    fakeMatchMedia(false)
    stop = initTheme()

    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY }))

    expect(theme.value).toBe('dark')
    expect(darkClass()).toBe(true)
  })
})
