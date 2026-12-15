import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import SignIn from './SignIn.vue'
import { setLocale } from '@/i18n/locale'

afterEach(() => setLocale('en'))

async function mountSignIn(path: string, auth = { isAuthenticated: () => false, login: vi.fn() }) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/sign-in', component: SignIn, props: { auth } },
      { path: '/:p(.*)*', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  const wrapper = mount({ template: '<RouterView />' }, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router, auth }
}

describe('SignIn', () => {
  it('goes to Keycloak and back to the page it came from', async () => {
    const { wrapper, auth } = await mountSignIn('/sign-in?returnTo=/tasks/1')

    expect(wrapper.find('h1').text()).toBe('Sign in to Task Manager')
    expect(wrapper.find('[role=alert]').exists()).toBe(false)
    await wrapper.find('button').trigger('click')

    expect(auth.login).toHaveBeenCalledWith('/tasks/1')
  })

  it('ignores a return address on another site', async () => {
    const { wrapper, auth } = await mountSignIn('/sign-in?returnTo=//evil.example/')

    await wrapper.find('button').trigger('click')

    expect(auth.login).toHaveBeenCalledWith('/')
  })

  it('explains an expired session, in Japanese in Japanese', async () => {
    setLocale('ja')
    const { wrapper } = await mountSignIn('/sign-in?reason=expired')

    expect(wrapper.find('[role=alert]').text()).toBe(
      'セッションの有効期限が切れました。もう一度サインインしてください。',
    )
    expect(wrapper.find('button').text()).toBe('サインイン')
  })

  it('says so when Keycloak cannot be reached', async () => {
    const login = vi.fn().mockRejectedValue(new Error('offline'))
    const { wrapper } = await mountSignIn('/sign-in', { isAuthenticated: () => false, login })

    await wrapper.find('button').trigger('click')
    await flushPromises()

    expect(wrapper.find('[role=alert]').text()).toBe(
      'Could not reach the sign-in service. Please try again later.',
    )
  })

  it('moves on when already signed in', async () => {
    const { router } = await mountSignIn('/sign-in?returnTo=/tasks/1', {
      isAuthenticated: () => true,
      login: vi.fn(),
    })

    expect(router.currentRoute.value.fullPath).toBe('/tasks/1')
  })
})
