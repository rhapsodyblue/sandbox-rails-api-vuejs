import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { setLocale } from '@/i18n/locale'
import { ApiError, type Task } from '@/lib/api'
import { mountAt } from '@/testing'

vi.mock('@/lib/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...original,
    getMe: vi.fn(),
    listTasks: vi.fn(),
    getTask: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteTask: vi.fn(),
  }
})
const api = await import('@/lib/api')

const task: Task = {
  id: '00000000-0000-4000-8000-000000000001',
  title: 'Prepare project proposal',
  description: 'Outline goals, scope, and timeline.',
  status: 'TODO',
  priority: 'MEDIUM',
  dueDate: null,
  createdAt: '2026-12-16T00:00:00.000Z',
  updatedAt: '2026-12-16T00:00:00.000Z',
}

beforeEach(() => vi.resetAllMocks())
afterEach(() => {
  setLocale('en')
  document.body.innerHTML = ''
})

describe('the task list', () => {
  it('shows the empty state, with the app name alone as the title', async () => {
    vi.mocked(api.listTasks).mockResolvedValue([])
    const { wrapper } = await mountAt('/')
    await flushPromises()

    expect(wrapper.text()).toContain('No tasks yet')
    expect(document.title).toBe('Task Manager')
  })

  it('lists the tasks, in Japanese in Japanese', async () => {
    setLocale('ja')
    vi.mocked(api.listTasks).mockResolvedValue([task])
    const { wrapper } = await mountAt('/')
    await flushPromises()

    expect(wrapper.find('h1').text()).toBe('タスク')
    expect(wrapper.find('#tasks').text()).toContain('Prepare project proposal')
    expect(wrapper.find('#tasks').text()).toContain('状態: 未着手')
    expect(wrapper.find('a[href="/tasks/new"]').text()).toBe('新規作成')
    expect(wrapper.find('button[aria-label]').attributes('aria-label')).toBe(
      'Prepare project proposalを削除',
    )
  })

  it('offers Retry when loading fails', async () => {
    vi.mocked(api.listTasks).mockRejectedValueOnce(new ApiError('Internal Server Error', 500))
    vi.mocked(api.listTasks).mockResolvedValueOnce([task])
    const { wrapper } = await mountAt('/')
    await flushPromises()

    expect(wrapper.find('[role=alert]').text()).toContain('The server ran into a problem.')
    await wrapper.find('[role=alert] button').trigger('click')
    await flushPromises()

    expect(wrapper.find('#tasks').text()).toContain('Prepare project proposal')
  })
})

describe('the task pages', () => {
  it('create a task, then show it', async () => {
    vi.mocked(api.createTask).mockResolvedValue(task)
    vi.mocked(api.getTask).mockResolvedValue(task)
    const { wrapper, router } = await mountAt('/tasks/new')
    expect(document.title).toBe('New task · Task Manager')

    await wrapper.find('#task_title').setValue('Prepare project proposal')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(api.createTask).toHaveBeenCalledWith({
      title: 'Prepare project proposal',
      description: undefined,
    })
    expect(router.currentRoute.value.path).toBe(`/tasks/${task.id}`)
    expect(wrapper.find('h1').text()).toBe('Prepare project proposal')
    expect(document.title).toBe('Prepare project proposal · Task Manager')
  })

  it('show “Task not found” for an unknown task', async () => {
    vi.mocked(api.getTask).mockRejectedValue(new ApiError('Task not found', 404))
    const { wrapper } = await mountAt(`/tasks/${task.id}/edit`)
    await flushPromises()

    expect(wrapper.find('[role=alert]').text()).toBe('Task not found.')
    expect(document.title).toBe('Task not found · Task Manager')
  })

  it('use the Japanese words on the detail page', async () => {
    setLocale('ja')
    vi.mocked(api.getTask).mockResolvedValue({ ...task, description: null })
    const { wrapper } = await mountAt(`/tasks/${task.id}`)
    await flushPromises()

    expect(wrapper.text()).toContain('説明はまだありません。')
    expect(wrapper.find(`a[href="/tasks/${task.id}/edit"]`).text()).toBe('編集')
    expect(wrapper.find('button[aria-label]').text()).toBe('削除')
  })
})

describe('unknown URLs', () => {
  it('show “Page not found” without the sidebar', async () => {
    const { wrapper } = await mountAt('/nowhere/at/all')

    expect(wrapper.find('h1').text()).toBe('Page not found')
    expect(wrapper.find('aside').exists()).toBe(false)
    expect(document.title).toBe('Page not found · Task Manager')
  })
})
