import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import SidebarResizer from './SidebarResizer.vue'
import { setLocale } from '@/i18n/locale'
import {
  initSidebar,
  setSidebarCollapsed,
  setSidebarWidth,
  sidebarCollapsed,
  sidebarWidth,
  SIDEBAR_WIDTH_STORAGE_KEY,
} from '@/lib/sidebar'

let stop: (() => void) | undefined

beforeEach(() => {
  localStorage.clear()
  stop = initSidebar()
  setSidebarWidth(256)
  setSidebarCollapsed(false)
  // Run animation frames at once; jsdom has no pointer capture.
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0)
    return 0 // the frame already ran: none is pending
  })
  HTMLElement.prototype.setPointerCapture = vi.fn()
})

afterEach(() => {
  stop?.()
  setLocale('en')
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const mountResizer = () =>
  mount(SidebarResizer, { attachTo: document.body, props: { controls: 'sidebar' } })

// jsdom has no PointerEvent: a MouseEvent with a pointer id does.
function pointer(type: string, clientX: number) {
  const event = new MouseEvent(type, { clientX, button: 0, bubbles: true, cancelable: true })
  return Object.assign(event, { pointerId: 1 })
}

describe('SidebarResizer', () => {
  it('is a window splitter with the width and its limits', () => {
    const separator = mountResizer().get('[role=separator]')
    expect(separator.attributes()).toMatchObject({
      'aria-label': 'Sidebar width',
      'aria-orientation': 'vertical',
      'aria-controls': 'sidebar',
      'aria-valuenow': '256',
      'aria-valuemin': '200',
      'aria-valuemax': '400',
      tabindex: '0',
    })
  })

  it('is named in Japanese in Japanese', () => {
    setLocale('ja')
    expect(mountResizer().get('[role=separator]').attributes('aria-label')).toBe('サイドバーの幅')
  })

  it('follows a drag, within the limits, and saves the width when it ends', async () => {
    const wrapper = mountResizer()
    const separator = wrapper.get('[role=separator]').element

    separator.dispatchEvent(pointer('pointerdown', 256))
    expect(document.documentElement.classList.contains('sidebar-resizing')).toBe(true)
    separator.dispatchEvent(pointer('pointermove', 300))
    expect(sidebarWidth.value).toBe(300)
    expect(localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY)).toBeNull()
    separator.dispatchEvent(pointer('pointermove', 900))
    expect(sidebarWidth.value).toBe(400)
    separator.dispatchEvent(pointer('pointerup', 900))

    expect(document.documentElement.classList.contains('sidebar-resizing')).toBe(false)
    expect(localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY)).toBe('400')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[role=separator]').attributes('aria-valuenow')).toBe('400')
  })

  it('ignores moves without a press', () => {
    mountResizer().get('[role=separator]').element.dispatchEvent(pointer('pointermove', 350))
    expect(sidebarWidth.value).toBe(256)
  })

  it('goes back to the default width on a double click', async () => {
    setSidebarWidth(352)
    await mountResizer().get('[role=separator]').trigger('dblclick')
    expect(sidebarWidth.value).toBe(256)
  })

  it('moves with the arrow keys, Home, and End, and closes the sidebar on Enter', async () => {
    const separator = mountResizer().get('[role=separator]')

    await separator.trigger('keydown', { key: 'ArrowRight' })
    expect(sidebarWidth.value).toBe(272)
    await separator.trigger('keydown', { key: 'ArrowLeft' })
    await separator.trigger('keydown', { key: 'ArrowLeft' })
    expect(sidebarWidth.value).toBe(240)
    await separator.trigger('keydown', { key: 'End' })
    expect(sidebarWidth.value).toBe(400)
    await separator.trigger('keydown', { key: 'Home' })
    expect(sidebarWidth.value).toBe(200)
    await separator.trigger('keydown', { key: 'Enter' })
    expect(sidebarCollapsed.value).toBe(true)
  })
})
