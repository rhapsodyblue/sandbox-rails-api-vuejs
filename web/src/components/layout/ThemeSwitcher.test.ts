import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ThemeSwitcher from './ThemeSwitcher.vue'
import { setLocale } from '@/i18n/locale'
import { setTheme, THEME_STORAGE_KEY } from '@/lib/theme'

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  localStorage.clear()
  setTheme('system')
})

afterEach(() => {
  setLocale('en')
  vi.unstubAllGlobals()
})

const radios = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('[role=radio]')

describe('ThemeSwitcher', () => {
  it('shows the three choices with the current one checked', () => {
    setLocale('ja')
    const wrapper = mount(ThemeSwitcher)

    expect(radios(wrapper).map((radio) => radio.text())).toEqual(['システム', 'ライト', 'ダーク'])
    expect(radios(wrapper).map((radio) => radio.attributes('aria-checked'))).toEqual([
      'true',
      'false',
      'false',
    ])
    expect(radios(wrapper).map((radio) => radio.attributes('tabindex'))).toEqual(['0', '-1', '-1'])
  })

  it('applies and saves a clicked choice', async () => {
    const wrapper = mount(ThemeSwitcher)

    await radios(wrapper)[2]!.trigger('click')

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(radios(wrapper)[2]!.attributes('aria-checked')).toBe('true')
  })

  it('moves the choice and the focus with the arrow keys, wrapping around', async () => {
    const wrapper = mount(ThemeSwitcher, { attachTo: document.body })

    await radios(wrapper)[0]!.trigger('keydown', { key: 'ArrowLeft' })

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(document.activeElement).toBe(radios(wrapper)[2]!.element)

    await radios(wrapper)[2]!.trigger('keydown', { key: 'ArrowRight' })

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
    expect(document.activeElement).toBe(radios(wrapper)[0]!.element)
    wrapper.unmount()
  })
})
