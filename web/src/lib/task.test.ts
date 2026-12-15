import { describe, expect, it } from 'vitest'

import { descriptionOrNull, validateTaskForm } from './task'

describe('validateTaskForm', () => {
  it('accepts a title and a description at their limits, counted in characters', () => {
    expect(
      validateTaskForm({ title: ` ${'あ'.repeat(200)} `, description: '😀'.repeat(2000) }),
    ).toEqual([])
  })

  it('reports every issue with the API’s messages', () => {
    expect(validateTaskForm({ title: '  ', description: 'x'.repeat(2001) })).toEqual([
      { path: 'title', message: 'Title is required' },
      { path: 'description', message: 'Description must be 2000 characters or fewer' },
    ])
    expect(validateTaskForm({ title: 'x'.repeat(201), description: '' })).toEqual([
      { path: 'title', message: 'Title must be 200 characters or fewer' },
    ])
  })
})

describe('descriptionOrNull', () => {
  it('is null for a blank description and the text as typed otherwise', () => {
    expect(descriptionOrNull(' \n ')).toBeNull()
    expect(descriptionOrNull(' as is ')).toBe(' as is ')
  })
})
