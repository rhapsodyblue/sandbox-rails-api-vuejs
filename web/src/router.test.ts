import { describe, expect, it } from 'vitest'

import { documentTitle } from './router'

describe('documentTitle', () => {
  it('puts the page name before the app name', () => {
    expect(documentTitle('Tasks')).toBe('Tasks · Task Manager')
  })

  it('is the app name alone without a page name', () => {
    expect(documentTitle()).toBe('Task Manager')
  })
})
