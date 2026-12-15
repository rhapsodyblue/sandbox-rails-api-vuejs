import { describe, expect, it, vi } from 'vitest'

import { ApiError, authMiddleware, errorMessageOf, isNotFound, unwrap } from './api'
import { onSessionExpired } from './session'

const response = (status: number) => new Response(null, { status, statusText: 'Status text' })

describe('unwrap', () => {
  it('returns the data of a successful response', () => {
    expect(unwrap({ data: [1], response: response(200) })).toEqual([1])
  })

  it('throws an ApiError with the body’s message and issues', () => {
    const issues = [{ path: 'title', message: 'Title is required' }]
    const error = (() => {
      try {
        unwrap({ error: { error: 'Request validation failed', issues }, response: response(400) })
      } catch (caught) {
        return caught
      }
    })()

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ message: 'Request validation failed', status: 400, issues })
  })

  it('falls back to the status text without a body', () => {
    expect(() => unwrap({ response: response(502) })).toThrow('Status text')
  })
})

describe('isNotFound and errorMessageOf', () => {
  it('tell the failures apart', () => {
    expect(isNotFound(new ApiError('Task not found', 404))).toBe(true)
    expect(isNotFound(new Error('Task not found'))).toBe(false)
    expect(errorMessageOf(new ApiError('Internal Server Error', 500))).toBe(
      'The server ran into a problem. Please try again.',
    )
    expect(errorMessageOf(new TypeError('Failed to fetch'))).toBe(
      'Could not reach the server. Check your connection and try again.',
    )
    expect(errorMessageOf(new ApiError('Not Found', 404))).toBe(
      'An unexpected error occurred. Please try again.',
    )
  })
})

describe('authMiddleware', () => {
  const run = async (auth: { getAccessToken: () => Promise<string | undefined> }) => {
    const middleware = authMiddleware(auth)
    const request = new Request('http://localhost/api/tasks')
    const result = await middleware.onRequest!({ request } as never)
    return (result as Request).headers.get('Authorization')
  }

  it('sends the access token as a bearer token', async () => {
    expect(await run({ getAccessToken: async () => 'token-1' })).toBe('Bearer token-1')
    expect(await run({ getAccessToken: async () => undefined })).toBeNull()
  })

  it('reports a 401 to a request with a token as an expired session', async () => {
    const expired = vi.fn()
    const unsubscribe = onSessionExpired(expired)
    const middleware = authMiddleware({ getAccessToken: async () => undefined })
    const signed = new Request('http://localhost/api/me', {
      headers: { Authorization: 'Bearer t' },
    })
    const unsigned = new Request('http://localhost/api/me')
    const respond = (request: Request, status: number) =>
      middleware.onResponse!({ request, response: new Response(null, { status }) } as never)

    await respond(signed, 401)
    await respond(signed, 404)
    // Without a token there was no session to expire.
    await respond(unsigned, 401)

    expect(expired).toHaveBeenCalledOnce()
    unsubscribe()
  })
})
