import type { components } from '@/types/api'

type ValidationIssue = components['schemas']['ValidationIssue']

/** An error response from the API (its English `error`), with the validation issues of a 400. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly issues: readonly ValidationIssue[] = [],
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404
}

/** What the SPA tells the user when the session cannot go on (token refresh failed, or a 401). */
export const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please sign in again.'

/**
 * The English message to show for a failed request (translated where it is shown): the server's
 * fault, an unreachable server, or anything else.
 */
export function errorMessageOf(error: unknown): string {
  if (error instanceof ApiError && error.status >= 500) {
    return 'The server ran into a problem. Please try again.'
  }
  if (error instanceof TypeError) {
    return 'Could not reach the server. Check your connection and try again.'
  }
  return 'An unexpected error occurred. Please try again.'
}
