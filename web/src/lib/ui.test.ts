import { describe, expect, it } from 'vitest'

import { button, card, field } from './ui'

describe('button', () => {
  it('is the design system’s gradient at 32px by default', () => {
    const classes = button()
    expect(classes).toContain('from-primary-gradient-start')
    expect(classes).toContain('h-8')
  })

  it('combines a variant and a size', () => {
    const classes = button('destructiveSolid', 'lg')
    expect(classes).toContain('bg-destructive-solid')
    expect(classes).toContain('h-9')
    expect(classes).not.toContain('from-primary-gradient-start')
  })

  it('shows the pointer cursor', () => {
    expect(button('ghost', 'icon')).toContain('cursor-pointer')
  })
})

describe('field and card', () => {
  it('append extra classes', () => {
    expect(field('h-9')).toMatch(/aria-invalid:border-destructive.* h-9$/)
    expect(card('p-6')).toMatch(/rounded-xl.* p-6$/)
    expect(card()).not.toMatch(/ $/)
  })
})
