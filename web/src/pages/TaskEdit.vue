<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import BackLink from '@/components/layout/BackLink.vue'
import PageContent from '@/components/layout/PageContent.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import TaskForm from '@/components/tasks/TaskForm.vue'
import TaskNotFound from '@/components/tasks/TaskNotFound.vue'
import ErrorMessage from '@/components/ui/ErrorMessage.vue'
import LoadingSkeleton from '@/components/ui/LoadingSkeleton.vue'
import { t } from '@/i18n/messages'
import { errorMessageOf, getTask, isNotFound, updateTask } from '@/lib/api'
import { useAsyncData } from '@/lib/async'
import { descriptionOrNull, type TaskFormValues } from '@/lib/task'
import { usePageTitle } from '@/lib/title'
import { card } from '@/lib/ui'

// `/tasks/:id/edit`.
const props = defineProps<{ id: string }>()
const router = useRouter()

const { data: task, error, loading, reload } = useAsyncData(() => getTask(props.id))
// Also set when the task disappears between loading and saving.
const deletedWhileEditing = ref(false)
const notFound = computed(() => deletedWhileEditing.value || isNotFound(error.value))

usePageTitle(() =>
  notFound.value ? t('Task not found') : error.value && !task.value ? t('Error') : t('Edit task'),
)

async function save(values: TaskFormValues) {
  try {
    await updateTask(props.id, {
      title: values.title,
      description: descriptionOrNull(values.description),
      status: values.status,
    })
  } catch (caught) {
    if (!isNotFound(caught)) throw caught
    deletedWhileEditing.value = true
    return
  }
  await router.push(`/tasks/${props.id}`)
}
</script>

<template>
  <TaskNotFound v-if="notFound" />
  <PageContent v-else narrow>
    <BackLink :to="`/tasks/${id}`" :label="t('Back to task')" />
    <PageHeader :title="t('Edit task')" :subtitle="t('Make changes to keep things up to date.')" />

    <ErrorMessage
      v-if="error && !task"
      :message="errorMessageOf(error)"
      retryable
      :retrying="loading"
      @retry="reload"
    />
    <div v-else :class="card(task ? 'p-6 max-md:p-4' : '')">
      <LoadingSkeleton v-if="!task" />
      <TaskForm
        v-else
        :task="task"
        :submit-label="t('Save changes')"
        :cancel-to="`/tasks/${id}`"
        :save="save"
      />
    </div>
  </PageContent>
</template>
