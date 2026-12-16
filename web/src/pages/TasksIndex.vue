<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { ref } from 'vue'

import PageContent from '@/components/layout/PageContent.vue'
import EmptyState from '@/components/tasks/EmptyState.vue'
import TaskRow from '@/components/tasks/TaskRow.vue'
import ErrorMessage from '@/components/ui/ErrorMessage.vue'
import LoadingSkeleton from '@/components/ui/LoadingSkeleton.vue'
import { t } from '@/i18n/messages'
import { deleteTask, errorMessageOf, isNotFound, listTasks, type Task } from '@/lib/api'
import { useAsyncData } from '@/lib/async'
import { usePageTitle } from '@/lib/title'
import { button, card } from '@/lib/ui'

// `/`: all tasks, newest first. The title is the app name alone, like the kmp web app.
usePageTitle(() => undefined)

const { data: tasks, error, loading, reload } = useAsyncData(listTasks)
const deletingId = ref<string>()
const deleteFailed = ref(false)

async function remove(task: Task) {
  deletingId.value = task.id
  deleteFailed.value = false
  try {
    await deleteTask(task.id)
  } catch (caught) {
    // Already gone (deleted in another tab, for example): the reload drops it.
    if (!isNotFound(caught)) deleteFailed.value = true
  } finally {
    deletingId.value = undefined
  }
  await reload()
}
</script>

<template>
  <PageContent>
    <div class="mb-6 flex items-center justify-between gap-4">
      <div>
        <h1 class="mb-1 text-2xl font-semibold tracking-tight text-brand">{{ t('Tasks') }}</h1>
        <p class="m-0 text-sm text-muted-foreground">{{ t('Create and manage your tasks.') }}</p>
      </div>
      <RouterLink to="/tasks/new" :class="button('default', 'lg')">
        <Plus :size="16" aria-hidden="true" />
        {{ t('New task (button)') }}
      </RouterLink>
    </div>

    <ErrorMessage
      v-if="deleteFailed"
      class="mb-4"
      message="The task could not be deleted. Please try again."
    />

    <ErrorMessage
      v-if="error && !tasks"
      :message="errorMessageOf(error)"
      retryable
      :retrying="loading"
      @retry="reload"
    />
    <div v-else :class="card()">
      <LoadingSkeleton v-if="!tasks" />
      <EmptyState v-else-if="tasks.length === 0" />
      <div v-else class="relative w-full overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b">
              <th
                class="h-10 py-0 pr-2 pl-4 text-left align-middle font-medium whitespace-nowrap text-foreground"
              >
                {{ t('Task') }}
              </th>
              <th
                class="h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground"
              >
                {{ t('Status') }}
              </th>
              <th class="h-10 py-0 pr-4 pl-2 text-right align-middle">
                <span class="sr-only">{{ t('Actions') }}</span>
              </th>
            </tr>
          </thead>
          <tbody id="tasks" class="[&_tr:last-child]:border-0">
            <TaskRow
              v-for="task in tasks"
              :key="task.id"
              :task="task"
              :deleting="deletingId === task.id"
              @delete="remove(task)"
            />
          </tbody>
        </table>
      </div>
    </div>
  </PageContent>
</template>
