import { afterEach, describe, expect, it } from 'vitest'

import { negotiateLocale, setLocale } from './locale'
import { t, tParts, translateMessage } from './messages'

afterEach(() => setLocale('en'))

describe('negotiateLocale', () => {
  it('picks the first of the browser’s languages that is Japanese or English', () => {
    expect(negotiateLocale(['ja'])).toBe('ja')
    expect(negotiateLocale(['ja-JP', 'en-US'])).toBe('ja')
    expect(negotiateLocale(['en-US', 'ja'])).toBe('en')
    expect(negotiateLocale(['fr', 'JA-jp'])).toBe('ja')
    expect(negotiateLocale(['fr'])).toBe('en')
    expect(negotiateLocale([])).toBe('en')
  })
})

describe('setLocale', () => {
  it('sets <html lang>', () => {
    setLocale('ja')
    expect(document.documentElement.lang).toBe('ja')
    setLocale('en')
    expect(document.documentElement.lang).toBe('en')
  })
})

describe('in English', () => {
  it('shows the keys, with values filled in and notes left out', () => {
    expect(t('Delete {title}', { title: 'Report' })).toBe('Delete Report')
    expect(tParts('Status: {status}')).toEqual(['Status: ', ''])
    expect(t('Edit task (button)')).toBe('Edit task')
    expect(t('New task (button)')).toBe('New task')
  })
})

describe('in Japanese', () => {
  it('translates, puts values where the language wants them, and uses the noted keys', () => {
    setLocale('ja')
    expect(t('Delete {title}', { title: 'Report' })).toBe('Reportを削除')
    expect(tParts('Signed in as {email}')).toEqual(['', ' でサインイン中'])
    expect(t('Edit task')).toBe('タスクを編集')
    expect(t('Edit task (button)')).toBe('編集')
    expect(t('Create task')).toBe('作成')
    expect(t('New task (button)')).toBe('新規作成')
  })

  it('translates the API’s messages and leaves unknown ones in English', () => {
    setLocale('ja')
    expect(translateMessage('Title is required')).toBe('タイトルを入力してください')
    expect(translateMessage('Status must be one of TODO, IN_PROGRESS, DONE')).toBe(
      'ステータスは TODO、IN_PROGRESS、DONE のいずれかを指定してください',
    )
    expect(translateMessage('Something new')).toBe('Something new')
  })
})
