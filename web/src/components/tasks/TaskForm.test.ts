import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import TaskForm from './TaskForm.vue'
import { setLocale } from '@/i18n/locale'
import { ApiError, type Task } from '@/lib/api'

afterEach(() => setLocale('en'))

const task: Task = {
  id: '00000000-0000-4000-8000-000000000001',
  title: 'Write specs',
  description: null,
  status: 'IN_PROGRESS',
  priority: 'MEDIUM',
  dueDate: null,
  createdAt: '2026-12-16T00:00:00.000Z',
  updatedAt: '2026-12-16T00:00:00.000Z',
}

function mountForm(props: Partial<InstanceType<typeof TaskForm>['$props']> = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:p(.*)*', component: {} }],
  })
  const save = vi.fn().mockResolvedValue(undefined)
  const wrapper = mount(TaskForm, {
    props: { submitLabel: 'Create task', cancelTo: '/', save, ...props },
    global: { plugins: [router] },
  })
  return { wrapper, save: (props.save as typeof save | undefined) ?? save }
}

describe('TaskForm', () => {
  it('has no status when creating', () => {
    const { wrapper } = mountForm()

    expect(wrapper.find('#task_status').exists()).toBe(false)
    expect(wrapper.find('button[type=submit]').text()).toBe('Create task')
  })

  it('is filled with the task, status included, when editing', () => {
    const { wrapper } = mountForm({ task, submitLabel: 'Save changes' })

    expect((wrapper.find('#task_title').element as HTMLInputElement).value).toBe('Write specs')
    const select = wrapper.find('#task_status').element as HTMLSelectElement
    expect(select.value).toBe('IN_PROGRESS')
    expect([...select.options].map((option) => option.text)).toEqual([
      'To do',
      'In progress',
      'Done',
    ])
  })

  it('validates on the client and links the messages to the fields', async () => {
    const { wrapper, save } = mountForm()

    await wrapper.find('form').trigger('submit')

    expect(save).not.toHaveBeenCalled()
    const input = wrapper.find('#task_title')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-describedby')).toBe('task_title_error')
    expect(wrapper.find('#task_title_error').text()).toBe('Title is required')
  })

  it('saves the values', async () => {
    const { wrapper, save } = mountForm({ task })

    await wrapper.find('#task_title').setValue('Renamed')
    await wrapper.find('#task_status').setValue('DONE')
    await wrapper.find('form').trigger('submit')

    expect(save).toHaveBeenCalledWith({ title: 'Renamed', description: '', status: 'DONE' })
  })

  it('shows the API’s issues on their fields, in Japanese in Japanese', async () => {
    setLocale('ja')
    const save = vi
      .fn()
      .mockRejectedValue(
        new ApiError('Request validation failed', 400, [
          { path: 'status', message: 'Status must be one of TODO, IN_PROGRESS, DONE' },
        ]),
      )
    const { wrapper } = mountForm({ task, submitLabel: '保存', save })

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('#task_status').attributes('aria-invalid')).toBe('true')
    expect(wrapper.find('#task_status_error').text()).toBe(
      'ステータスは TODO、IN_PROGRESS、DONE のいずれかを指定してください',
    )
    expect(wrapper.find('label[for=task_title]').text()).toBe('タスク名 *')
    expect(wrapper.find('a').text()).toBe('キャンセル')
  })

  it('shows other failures above the fields', async () => {
    const save = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    const { wrapper } = mountForm({ save })

    await wrapper.find('#task_title').setValue('A')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role=alert]').text()).toBe(
      'Could not reach the server. Check your connection and try again.',
    )
  })
})
