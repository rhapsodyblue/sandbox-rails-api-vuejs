<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import BackLink from '@/components/layout/BackLink.vue'
import PageContent from '@/components/layout/PageContent.vue'
import DeleteTaskButton from '@/components/tasks/DeleteTaskButton.vue'
import StatusBadge from '@/components/tasks/StatusBadge.vue'
import TaskNotFound from '@/components/tasks/TaskNotFound.vue'
import ErrorMessage from '@/components/ui/ErrorMessage.vue'
import LoadingSkeleton from '@/components/ui/LoadingSkeleton.vue'
import { t } from '@/i18n/messages'
import { deleteTask, errorMessageOf, getTask, isNotFound } from '@/lib/api'
import { useAsyncData } from '@/lib/async'
import { usePageTitle } from '@/lib/title'
import { button, card } from '@/lib/ui'

// `/tasks/:id`.
const props = defineProps<{ id: string }>()
const router = useRouter()

const { data: task, error, loading, reload } = useAsyncData(() => getTask(props.id))
const notFound = computed(() => isNotFound(error.value))
const deleting = ref(false)
const deleteFailed = ref(false)

usePageTitle(() =>
  task.value
    ? task.value.title
    : notFound.value
      ? t('Task not found')
      : error.value
        ? t('Error')
        : undefined,
)

async function remove() {
  deleting.value = true
  deleteFailed.value = false
  try {
    await deleteTask(props.id)
    await router.push('/')
  } catch (caught) {
    if (isNotFound(caught)) await router.push('/')
    else deleteFailed.value = true
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <TaskNotFound v-if="notFound" />
  <PageContent v-else narrow>
    <BackLink to="/" :label="t('Back to tasks')" />

    <ErrorMessage
      v-if="error && !task"
      :message="errorMessageOf(error)"
      retryable
      :retrying="loading"
      @retry="reload"
    />
    <div v-else-if="!task" :class="card()"><LoadingSkeleton /></div>
    <div v-else :class="card('p-7 max-md:p-5')">
      <ErrorMessage
        v-if="deleteFailed"
        class="mb-5"
        message="The task could not be deleted. Please try again."
      />
      <div class="mb-5 flex items-center gap-3">
        <StatusBadge :status="task.status" />
      </div>
      <h1 class="mb-3 text-2xl font-semibold tracking-tight break-words text-brand">
        {{ task.title }}
      </h1>
      <p
        class="mb-6 min-h-10 text-sm leading-relaxed break-words whitespace-pre-wrap text-muted-foreground"
      >
        {{ task.description ?? t('No description has been added.') }}
      </p>
      <div class="flex justify-end gap-2 border-t pt-5">
        <DeleteTaskButton :task="task" :disabled="deleting" @confirm="remove" />
        <RouterLink
          :to="`/tasks/${task.id}/edit`"
          :class="button('default', 'lg')"
          class="min-w-20"
        >
          {{ t('Edit task (button)') }}
        </RouterLink>
      </div>
    </div>
  </PageContent>
</template>
