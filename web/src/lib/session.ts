// "The session has expired" notifications (from sandbox-bun-hono-react-router): raised when the
// access token cannot be refreshed or the API answers 401. The router sends the user to sign in.

type SessionExpiredListener = () => void

const listeners = new Set<SessionExpiredListener>()

/** Subscribes to session expiry; returns a function that unsubscribes. */
export function onSessionExpired(listener: SessionExpiredListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function notifySessionExpired(): void {
  for (const listener of listeners) listener()
}
