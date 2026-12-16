import { mount } from '@vue/test-utils'
import { beforeAll, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import ConfirmDialog from './ConfirmDialog.vue'
import { requestConfirm } from '@/lib/confirm'

// jsdom has <dialog> without showModal() and close().
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function (returnValue?: string) {
    if (returnValue !== undefined) this.returnValue = returnValue
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})

const options = { title: 'Delete task?', message: 'Delete “A”?', confirmLabel: 'Delete task' }

async function answer(button: 'cancel' | 'confirm') {
  const wrapper = mount(ConfirmDialog, { attachTo: document.body })
  const answered = requestConfirm(options)
  await nextTick()

  const dialog = wrapper.find('dialog').element as HTMLDialogElement
  expect(dialog.open).toBe(true)
  expect(wrapper.find('#confirm-dialog-title').text()).toBe('Delete task?')
  expect(wrapper.find('#confirm-dialog-message').text()).toBe('Delete “A”?')
  dialog.close(wrapper.find(`button[value=${button}]`).attributes('value'))

  const result = await answered
  wrapper.unmount()
  return result
}

describe('ConfirmDialog', () => {
  it('resolves true for the confirm button', async () => {
    expect(await answer('confirm')).toBe(true)
  })

  it('resolves false for Cancel', async () => {
    expect(await answer('cancel')).toBe(false)
  })

  it('cancels on a click outside the box (on the backdrop)', async () => {
    const wrapper = mount(ConfirmDialog, { attachTo: document.body })
    const answered = requestConfirm(options)
    await nextTick()

    await wrapper.find('form').trigger('click')
    expect((wrapper.find('dialog').element as HTMLDialogElement).open).toBe(true)

    await wrapper.find('dialog').trigger('click')
    expect(await answered).toBe(false)
    wrapper.unmount()
  })
})
