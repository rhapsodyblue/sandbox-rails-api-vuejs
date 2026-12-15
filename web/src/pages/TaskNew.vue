<script setup lang="ts">
import { useRouter } from 'vue-router'

import BackLink from '@/components/layout/BackLink.vue'
import PageContent from '@/components/layout/PageContent.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import TaskForm from '@/components/tasks/TaskForm.vue'
import { t } from '@/i18n/messages'
import { createTask } from '@/lib/api'
import { descriptionOrNull, type TaskFormValues } from '@/lib/task'
import { usePageTitle } from '@/lib/title'
import { card } from '@/lib/ui'

// `/tasks/new`.
usePageTitle(() => t('New task'))
const router = useRouter()

async function save(values: TaskFormValues) {
  // The create body has no null description: a blank one is left out (stored as null).
  const description = descriptionOrNull(values.description) ?? undefined
  const task = await createTask({ title: values.title, description })
  await router.push(`/tasks/${task.id}`)
}
</script>

<template>
  <PageContent narrow>
    <BackLink to="/" :label="t('Back to tasks')" />
    <PageHeader :title="t('Create a task')" :subtitle="t('Write it down, then make it happen.')" />
    <div :class="card('p-6 max-md:p-4')">
      <TaskForm :submit-label="t('Create task')" cancel-to="/" :save="save" />
    </div>
  </PageContent>
</template>
