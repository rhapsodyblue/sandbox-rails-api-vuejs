import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  clampSidebarWidth,
  initSidebar,
  previewSidebarWidth,
  readSidebarCollapsed,
  readSidebarWidth,
  setSidebarCollapsed,
  setSidebarWidth,
  sidebarCollapsed,
  sidebarWidth,
  SIDEBAR_STORAGE_KEY,
  SIDEBAR_WIDTH_STORAGE_KEY,
} from './sidebar'

const root = document.documentElement
const collapsedClass = () => root.classList.contains('sidebar-collapsed')
const widthVariable = () => root.style.getPropertyValue('--sidebar-width')

let stop: (() => void) | undefined

beforeEach(() => {
  localStorage.clear()
  root.classList.remove('sidebar-collapsed')
  root.style.removeProperty('--sidebar-width')
  stop = initSidebar()
})

afterEach(() => {
  stop?.()
  stop = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('reading the saved state', () => {
  it('is open at the default width when nothing or something invalid is saved', () => {
    expect(readSidebarCollapsed()).toBe(false)
    expect(readSidebarWidth()).toBe(256)
    localStorage.setItem(SIDEBAR_STORAGE_KEY, 'closed')
    for (const value of ['wide', '199', '401', '']) {
      localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, value)
      expect(readSidebarWidth()).toBe(256)
    }
    expect(readSidebarCollapsed()).toBe(false)
  })

  it('reads a saved closed state and width', () => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, 'collapsed')
    localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, '320')
    expect(readSidebarCollapsed()).toBe(true)
    expect(readSidebarWidth()).toBe(320)
  })

  it('falls back to the defaults when storage cannot be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readSidebarCollapsed()).toBe(false)
    expect(readSidebarWidth()).toBe(256)
  })
})

describe('clampSidebarWidth', () => {
  it('keeps widths between 200 and 400, in whole pixels', () => {
    expect(clampSidebarWidth(120)).toBe(200)
    expect(clampSidebarWidth(512)).toBe(400)
    expect(clampSidebarWidth(300.6)).toBe(301)
    expect(clampSidebarWidth(Number.NaN)).toBe(256)
  })
})

describe('changing the state', () => {
  it('closes and opens, on <html> and in storage', () => {
    setSidebarCollapsed(true)
    expect(sidebarCollapsed.value).toBe(true)
    expect(collapsedClass()).toBe(true)
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe('collapsed')

    setSidebarCollapsed(false)
    expect(collapsedClass()).toBe(false)
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBeNull()
  })

  it('sets the width within the limits, and saves only a width other than the default', () => {
    setSidebarWidth(999)
    expect(sidebarWidth.value).toBe(400)
    expect(widthVariable()).toBe('400px')
    expect(localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY)).toBe('400')

    setSidebarWidth(256)
    expect(localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY)).toBeNull()
  })

  it('shows a width without saving it while dragging', () => {
    previewSidebarWidth(300)
    expect(widthVariable()).toBe('300px')
    expect(localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY)).toBeNull()
  })

  it('still changes for this page when storage cannot be written', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    setSidebarCollapsed(true)
    expect(collapsedClass()).toBe(true)
  })
})

describe('initSidebar', () => {
  it('applies the saved state', () => {
    stop?.()
    localStorage.setItem(SIDEBAR_STORAGE_KEY, 'collapsed')
    localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, '320')
    stop = initSidebar()
    expect(collapsedClass()).toBe(true)
    expect(widthVariable()).toBe('320px')
  })

  it('follows a change made in another tab', () => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, 'collapsed')
    localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, '288')
    window.dispatchEvent(new StorageEvent('storage', { key: SIDEBAR_WIDTH_STORAGE_KEY }))
    expect(sidebarCollapsed.value).toBe(true)
    expect(widthVariable()).toBe('288px')
  })

  const press = (init: KeyboardEventInit, target: EventTarget = document.body) => {
    const event = new KeyboardEvent('keydown', {
      key: 'b',
      bubbles: true,
      cancelable: true,
      ...init,
    })
    target.dispatchEvent(event)
    return event
  }

  it('toggles on Ctrl+B and ⌘B', () => {
    const event = press({ ctrlKey: true })
    expect(sidebarCollapsed.value).toBe(true)
    expect(event.defaultPrevented).toBe(true)
    press({ metaKey: true })
    expect(sidebarCollapsed.value).toBe(false)
  })

  it('ignores B alone, other modifiers, typing, and an open dialog', () => {
    press({})
    press({ ctrlKey: true, shiftKey: true })
    const input = document.body.appendChild(document.createElement('input'))
    press({ ctrlKey: true }, input)
    const dialog = document.body.appendChild(document.createElement('dialog'))
    dialog.setAttribute('open', '')
    press({ ctrlKey: true })
    expect(sidebarCollapsed.value).toBe(false)
  })
})
