import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import UserMenu from './UserMenu.vue'
import { setLocale } from '@/i18n/locale'
import { setTheme } from '@/lib/theme'

afterEach(() => {
  setLocale('en')
  document.body.innerHTML = ''
})

function mountMenu(props: { admin?: boolean; logout?: () => Promise<void> } = {}) {
  return mount(UserMenu, {
    attachTo: document.body,
    props: {
      username: 'alice',
      admin: props.admin,
      auth: { logout: props.logout ?? vi.fn().mockResolvedValue(undefined) },
    },
  })
}

describe('UserMenu', () => {
  it('starts closed, with the avatar and the username on the button', () => {
    const wrapper = mountMenu()
    const trigger = wrapper.get('button[aria-expanded]')

    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(trigger.attributes('aria-label')).toBe('Account menu')
    expect(trigger.text()).toContain('alice')
    expect(wrapper.find('[role=radiogroup]').exists()).toBe(false)
  })

  it('opens on a click and shows who is logged in, the theme, and Log out', async () => {
    const wrapper = mountMenu()
    const trigger = wrapper.get('button[aria-expanded]')

    await trigger.trigger('click')

    expect(trigger.attributes('aria-expanded')).toBe('true')
    const panel = wrapper.get(`#${trigger.attributes('aria-controls')}`)
    expect(panel.find('p').text()).toBe('Logged in as alice')
    expect(panel.find('[role=radiogroup]').exists()).toBe(true)
    expect(panel.find('button:not([role=radio])').text()).toBe('Log out')
  })

  it('marks admins, in Japanese in Japanese', async () => {
    setLocale('ja')
    const wrapper = mountMenu({ admin: true })

    await wrapper.get('button[aria-expanded]').trigger('click')

    expect(wrapper.get('button[aria-expanded]').attributes('aria-label')).toBe('アカウントメニュー')
    expect(wrapper.find('p').text()).toBe('alice でログイン中（管理者）')
    expect(wrapper.find('[role=radiogroup]').attributes('aria-label')).toBe('テーマ')
    expect(wrapper.findAll('button').map((b) => b.text())).toContain('ログアウト')
  })

  it('closes on Escape and gives the focus back to the button', async () => {
    const wrapper = mountMenu()
    const trigger = wrapper.get('button[aria-expanded]')
    await trigger.trigger('click')

    await wrapper.get('[role=radiogroup]').trigger('keydown', { key: 'Escape' })

    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger.element)
  })

  it('closes on a click outside, but not on a click inside', async () => {
    const wrapper = mountMenu()
    const trigger = wrapper.get('button[aria-expanded]')
    await trigger.trigger('click')

    wrapper
      .get('[role=radiogroup]')
      .element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(trigger.attributes('aria-expanded')).toBe('true')

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(trigger.attributes('aria-expanded')).toBe('false')
  })

  it('stays open when a theme is chosen', async () => {
    const wrapper = mountMenu()
    await wrapper.get('button[aria-expanded]').trigger('click')

    await wrapper.findAll('[role=radio]')[2]!.trigger('click')

    expect(wrapper.get('button[aria-expanded]').attributes('aria-expanded')).toBe('true')
    setTheme('system')
  })

  it('logs out', async () => {
    const logout = vi.fn().mockResolvedValue(undefined)
    const wrapper = mountMenu({ logout })
    await wrapper.get('button[aria-expanded]').trigger('click')

    await wrapper.get('button:not([role=radio]):not([aria-expanded])').trigger('click')

    expect(logout).toHaveBeenCalledOnce()
  })
})
