import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import AppLayout from './AppLayout.vue'
import { setLocale } from '@/i18n/locale'
import { initSidebar, setSidebarCollapsed, sidebarCollapsed } from '@/lib/sidebar'

vi.mock('@/lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api')>()),
  getMe: vi.fn().mockResolvedValue({ username: 'alice', admin: false }),
}))

let stop: (() => void) | undefined

beforeEach(() => {
  localStorage.clear()
  stop = initSidebar()
  setSidebarCollapsed(false)
})

afterEach(() => {
  stop?.()
  setLocale('en')
  document.body.innerHTML = ''
})

async function mountLayout() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<p>page</p>' } }],
  })
  await router.push('/')
  const wrapper = mount(AppLayout, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return wrapper
}

const closeButton = (wrapper: Awaited<ReturnType<typeof mountLayout>>) =>
  wrapper.get('button[aria-expanded="true"][aria-controls]')
const openButton = (wrapper: Awaited<ReturnType<typeof mountLayout>>) =>
  wrapper.get('button[aria-expanded="false"][aria-label="Open sidebar"]')

describe('AppLayout sidebar toggle', () => {
  it('has a close button for the sidebar, with the shortcut in its tooltip', async () => {
    const wrapper = await mountLayout()
    const button = closeButton(wrapper)
    expect(button.attributes('aria-label')).toBe('Close sidebar')
    expect(button.attributes('aria-controls')).toBe(wrapper.get('aside').attributes('id'))
    expect(button.attributes('title')).toMatch(/^Close sidebar \((Ctrl\+B|⌘B)\)$/)
  })

  it('closes the sidebar and moves the focus to the open button, and back', async () => {
    const wrapper = await mountLayout()
    const close = closeButton(wrapper)
    ;(close.element as HTMLButtonElement).focus()

    await close.trigger('click')
    await flushPromises()
    expect(sidebarCollapsed.value).toBe(true)
    expect(document.activeElement).toBe(openButton(wrapper).element)

    await openButton(wrapper).trigger('click')
    await flushPromises()
    expect(sidebarCollapsed.value).toBe(false)
    expect(document.activeElement).toBe(close.element)
  })

  it('leaves the focus alone when the sidebar closes from elsewhere', async () => {
    const wrapper = await mountLayout()
    const elsewhere = document.body.appendChild(document.createElement('button'))
    elsewhere.focus()

    setSidebarCollapsed(true)
    await flushPromises()
    expect(document.activeElement).toBe(elsewhere)
    expect(wrapper.find('button[aria-label="Open sidebar"]').exists()).toBe(true)
  })

  it('is in Japanese in Japanese', async () => {
    setLocale('ja')
    const wrapper = await mountLayout()
    expect(closeButton(wrapper).attributes('aria-label')).toBe('サイドバーを閉じる')
    expect(wrapper.find('button[aria-label="サイドバーを開く"]').exists()).toBe(true)
  })

  it('closes the account menu with the sidebar', async () => {
    const wrapper = await mountLayout()
    const account = wrapper.get('button[aria-label="Account menu"]')
    await account.trigger('click')
    expect(account.attributes('aria-expanded')).toBe('true')

    setSidebarCollapsed(true)
    await flushPromises()
    expect(account.attributes('aria-expanded')).toBe('false')
  })
})
