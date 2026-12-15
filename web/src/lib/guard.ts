import type { RouteLocationNormalized, Router } from 'vue-router'

import type { AuthClient } from './auth'
import { onSessionExpired } from './session'

declare module 'vue-router' {
  interface RouteMeta {
    /** Open without signing in (the sign-in and not-found pages). */
    public?: boolean
  }
}

/**
 * The page to come back to after signing in, without its fragment: the app has no hash routes,
 * and keycloak-js's silent session check returns with one (`#error=login_required&state=…`).
 */
function returnPathOf(route: RouteLocationNormalized): string {
  return route.fullPath.split('#')[0] ?? '/'
}

/** Why the sign-in page shows an alert (its `reason` query). */
export type SignInReason = 'expired' | 'unavailable'

/**
 * Keeps signed-out users on the sign-in page: the first navigation waits for Keycloak, and pages
 * that are not `meta.public` redirect to `/sign-in?returnTo=…` until the user signs in. An expired
 * session (token refresh failed, or a 401) sends the user there too, with a notice.
 */
export function installAuthGuard(router: Router, auth: Pick<AuthClient, 'initialize'>): void {
  router.beforeEach(async (to) => {
    let signedIn: boolean
    try {
      signedIn = await auth.initialize()
    } catch {
      // Keycloak is unreachable: only the public pages work.
      if (to.meta.public) return true
      return { name: 'sign-in', query: { returnTo: returnPathOf(to), reason: 'unavailable' } }
    }
    // keycloak-js removes its callback's fragment (`#state=…&code=…`) from the address bar, but
    // the navigation started with it and would put it back. The app has no hash routes.
    if (to.hash) return { path: to.path, query: to.query, replace: true }
    if (to.meta.public || signedIn) return true
    return { name: 'sign-in', query: { returnTo: returnPathOf(to) } }
  })

  onSessionExpired(() => {
    const current = router.currentRoute.value
    if (current.name === 'sign-in') return
    void router.push({
      name: 'sign-in',
      query: { returnTo: returnPathOf(current), reason: 'expired' },
    })
  })
}

/** A same-origin path to return to after signing in: `returnTo` if it is one, else the list. */
export function safeReturnTo(returnTo: unknown): string {
  return typeof returnTo === 'string' && returnTo.startsWith('/') && !returnTo.startsWith('//')
    ? returnTo
    : '/'
}
