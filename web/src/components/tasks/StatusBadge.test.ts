import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'

import StatusBadge from './StatusBadge.vue'
import { setLocale } from '@/i18n/locale'

afterEach(() => setLocale('en'))

describe('StatusBadge', () => {
  it('shows the label, read out with “Status:”, in the variant’s colors', () => {
    const wrapper = mount(StatusBadge, { props: { status: 'IN_PROGRESS' } })

    expect(wrapper.text()).toBe('Status: In progress')
    expect(wrapper.find('.sr-only').text()).toBe('Status:')
    expect(wrapper.classes()).toContain('bg-attention-bg')
  })

  it('is Japanese in Japanese', () => {
    setLocale('ja')
    const wrapper = mount(StatusBadge, { props: { status: 'DONE' } })

    expect(wrapper.text()).toBe('状態: 完了')
    expect(wrapper.classes()).toContain('bg-positive-bg')
  })
})
