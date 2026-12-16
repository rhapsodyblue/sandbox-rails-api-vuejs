import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import UserMenu from './UserMenu.vue'
import { setLocale } from '@/i18n/locale'

afterEach(() => setLocale('en'))

describe('UserMenu', () => {
  it('shows who is signed in', () => {
    const wrapper = mount(UserMenu, { props: { username: 'alice', auth: { logout: vi.fn() } } })

    expect(wrapper.find('p').text()).toBe('Signed in as alice')
  })

  it('marks admins, in Japanese in Japanese', () => {
    setLocale('ja')
    const wrapper = mount(UserMenu, {
      props: { username: 'alice', admin: true, auth: { logout: vi.fn() } },
    })

    expect(wrapper.find('p').text()).toBe('alice でサインイン中（管理者）')
    expect(wrapper.find('button:not([role=radio])').text()).toBe('サインアウト')
    expect(wrapper.find('[role=radiogroup]').attributes('aria-label')).toBe('テーマ')
  })

  it('signs out', async () => {
    const logout = vi.fn().mockResolvedValue(undefined)
    const wrapper = mount(UserMenu, { props: { username: 'alice', auth: { logout } } })

    await wrapper.find('button:not([role=radio])').trigger('click')

    expect(logout).toHaveBeenCalledOnce()
  })
})
