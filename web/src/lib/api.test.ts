import { describe, expect, it } from 'vitest'

import { ApiError, errorMessageOf, isNotFound, unwrap } from './api'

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
