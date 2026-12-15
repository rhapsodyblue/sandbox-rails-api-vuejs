import Keycloak from 'keycloak-js'

import { ApiError, SESSION_EXPIRED_MESSAGE } from './errors'
import { notifySessionExpired } from './session'
import { currentLocale } from '@/i18n/locale'

// Sign-in with Keycloak in the browser (keycloak-js: the authorization code flow with PKCE),
// ported from sandbox-bun-hono-react-router (`lib/keycloak.ts`). The access token stays in memory
// (keycloak-js's default), is refreshed before it expires, and goes to the API as a bearer token
// (`lib/api.ts`). The API verifies it; this module only obtains it.

type KeycloakClient = Pick<
  Keycloak,
  'init' | 'login' | 'logout' | 'updateToken' | 'authenticated' | 'token' | 'tokenParsed'
>

export type AuthClient = {
  /** Connects to Keycloak once (later calls share the result): true when signed in. */
  initialize: () => Promise<boolean>
  isAuthenticated: () => boolean
  /** Goes to Keycloak's sign-in page, in the pages' language; comes back to `returnTo`. */
  login: (returnTo: string) => Promise<void>
  /** Ends the Keycloak session too, then comes back to the sign-in page. */
  logout: () => Promise<void>
  /** A fresh access token, or undefined when signed out. Throws 401 when it cannot be refreshed. */
  getAccessToken: () => Promise<string | undefined>
  getUsername: () => string | undefined
}

/** Wraps a Keycloak instance with what the app needs. Tests pass a fake `KeycloakClient`. */
export function createAuthClient(keycloak: KeycloakClient): AuthClient {
  let initialization: Promise<boolean> | undefined

  return {
    initialize() {
      initialization ??= keycloak
        .init({
          pkceMethod: 'S256',
          // A reload asks Keycloak (a redirect with prompt=none) whether its session is still
          // there, so the user stays signed in without clicking "Sign in" again.
          onLoad: 'check-sso',
          checkLoginIframe: false,
        })
        .catch((error: unknown) => {
          initialization = undefined
          throw error
        })
      return initialization
    },

    isAuthenticated() {
      return keycloak.authenticated === true
    },

    login(returnTo) {
      return keycloak.login({
        redirectUri: new URL(returnTo, window.location.origin).href,
        locale: currentLocale(),
      })
    },

    logout() {
      return keycloak.logout({ redirectUri: `${window.location.origin}/sign-in` })
    },

    async getAccessToken() {
      if (!keycloak.authenticated) return undefined
      try {
        // Refreshes when it expires within 30 seconds.
        await keycloak.updateToken(30)
      } catch {
        // The refresh token expired, or the session ended in Keycloak.
        notifySessionExpired()
        throw new ApiError(SESSION_EXPIRED_MESSAGE, 401)
      }
      return keycloak.token ?? undefined
    },

    getUsername() {
      const claims = keycloak.tokenParsed as { preferred_username?: string } | undefined
      return claims?.preferred_username
    },
  }
}

export const authClient = createAuthClient(
  new Keycloak({
    url: import.meta.env.VITE_KEYCLOAK_URL ?? 'http://localhost:8181',
    realm: 'task-app',
    clientId: 'task-web',
  }),
)
