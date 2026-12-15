import { afterEach, describe, expect, it, vi } from 'vitest'

import { createAuthClient } from './auth'
import { ApiError } from './errors'
import { onSessionExpired } from './session'
import { setLocale } from '@/i18n/locale'

afterEach(() => setLocale('en'))

function fakeKeycloak(overrides: Record<string, unknown> = {}) {
  return {
    init: vi.fn().mockResolvedValue(true),
    login: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn().mockResolvedValue(undefined),
    updateToken: vi.fn().mockResolvedValue(false),
    authenticated: true,
    token: 'access-token',
    tokenParsed: { preferred_username: 'alice' },
    ...overrides,
  }
}

describe('createAuthClient', () => {
  it('initializes once, with PKCE and a silent session check', async () => {
    const keycloak = fakeKeycloak()
    const auth = createAuthClient(keycloak)

    expect(await auth.initialize()).toBe(true)
    await auth.initialize()

    expect(keycloak.init).toHaveBeenCalledTimes(1)
    expect(keycloak.init).toHaveBeenCalledWith({
      pkceMethod: 'S256',
      onLoad: 'check-sso',
      checkLoginIframe: false,
    })
  })

  it('tries again after a failed initialization (Keycloak was unreachable)', async () => {
    const keycloak = fakeKeycloak({
      init: vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(false),
    })
    const auth = createAuthClient(keycloak)

    await expect(auth.initialize()).rejects.toThrow('offline')
    expect(await auth.initialize()).toBe(false)
  })

  it('signs in in the pages’ language and comes back to the page', async () => {
    setLocale('ja')
    const keycloak = fakeKeycloak()

    await createAuthClient(keycloak).login('/tasks/new')

    expect(keycloak.login).toHaveBeenCalledWith({
      redirectUri: `${window.location.origin}/tasks/new`,
      locale: 'ja',
    })
  })

  it('signs out to the sign-in page', async () => {
    const keycloak = fakeKeycloak()

    await createAuthClient(keycloak).logout()

    expect(keycloak.logout).toHaveBeenCalledWith({
      redirectUri: `${window.location.origin}/sign-in`,
    })
  })

  it('refreshes the token before handing it out, and has none when signed out', async () => {
    const keycloak = fakeKeycloak()

    expect(await createAuthClient(keycloak).getAccessToken()).toBe('access-token')
    expect(keycloak.updateToken).toHaveBeenCalledWith(30)
    expect(await createAuthClient(fakeKeycloak({ authenticated: false })).getAccessToken()).toBe(
      undefined,
    )
  })

  it('reports an expired session when the token cannot be refreshed', async () => {
    const expired = vi.fn()
    const unsubscribe = onSessionExpired(expired)
    const auth = createAuthClient(
      fakeKeycloak({ updateToken: vi.fn().mockRejectedValue(new Error('refresh failed')) }),
    )

    const error = await auth.getAccessToken().catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 401 })
    expect(expired).toHaveBeenCalledOnce()
    unsubscribe()
  })

  it('reads the username from the token', () => {
    expect(createAuthClient(fakeKeycloak()).getUsername()).toBe('alice')
  })
})
