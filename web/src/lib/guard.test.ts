import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { installAuthGuard, safeReturnTo } from './guard'
import { notifySessionExpired } from './session'

const Page = { template: '<div />' }

function routerWith(initialize: () => Promise<boolean>) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Page },
      { path: '/tasks/:id', component: Page },
      { path: '/sign-in', name: 'sign-in', component: Page, meta: { public: true } },
    ],
  })
  installAuthGuard(router, { initialize })
  return router
}

describe('installAuthGuard', () => {
  it('lets signed-in users through', async () => {
    const router = routerWith(async () => true)

    await router.push('/tasks/1')

    expect(router.currentRoute.value.fullPath).toBe('/tasks/1')
  })

  it('drops keycloak-js callback fragments from the URL', async () => {
    const router = routerWith(async () => true)

    await router.push('/tasks/1?x=1#state=abc&code=secret')

    expect(router.currentRoute.value.fullPath).toBe('/tasks/1?x=1')
  })

  it('sends signed-out users to sign in, remembering the page', async () => {
    const router = routerWith(async () => false)

    await router.push('/tasks/1?x=1#error=login_required&state=abc')

    expect(router.currentRoute.value.name).toBe('sign-in')
    expect(router.currentRoute.value.query).toEqual({ returnTo: '/tasks/1?x=1' })
  })

  it('says so when Keycloak cannot be reached, and keeps public pages open', async () => {
    const router = routerWith(() => Promise.reject(new Error('offline')))

    await router.push('/')
    expect(router.currentRoute.value.query).toEqual({ returnTo: '/', reason: 'unavailable' })

    await router.push('/sign-in')
    expect(router.currentRoute.value.fullPath).toBe('/sign-in')
  })

  it('sends the user to sign in when the session expires', async () => {
    const router = routerWith(async () => true)
    await router.push('/tasks/1')

    notifySessionExpired()
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('sign-in'))

    expect(router.currentRoute.value.query).toEqual({ returnTo: '/tasks/1', reason: 'expired' })
  })
})

describe('safeReturnTo', () => {
  it('keeps same-origin paths and drops anything else', () => {
    expect(safeReturnTo('/tasks/1?x=1')).toBe('/tasks/1?x=1')
    expect(safeReturnTo('//evil.example/path')).toBe('/')
    expect(safeReturnTo('https://evil.example/')).toBe('/')
    expect(safeReturnTo(undefined)).toBe('/')
    expect(safeReturnTo(['/a'])).toBe('/')
  })
})
