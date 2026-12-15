import { describe, expect, it } from 'vitest'

import { documentTitle } from './title'

describe('documentTitle', () => {
  it('puts the page name before the app name', () => {
    expect(documentTitle('New task')).toBe('New task · Task Manager')
  })

  it('is the app name alone without a page name', () => {
    expect(documentTitle()).toBe('Task Manager')
  })
})
