<script setup lang="ts">
import { Check, ChevronDown } from '@lucide/vue'
import { computed, reactive, ref } from 'vue'

import ErrorMessage from '@/components/ui/ErrorMessage.vue'
import { t, translateMessage } from '@/i18n/messages'
import { ApiError, errorMessageOf, type Task, type ValidationIssue } from '@/lib/api'
import { STATUS_OPTIONS, type TaskFormValues, validateTaskForm } from '@/lib/task'
import { button, field } from '@/lib/ui'

// The create form (no status) and the edit form (`task` set), ported from sandbox-go-nuxtjs. It
// validates on the client first, then calls `save`; an ApiError with issues (400) is shown on the
// fields, any other error as an alert above them. `novalidate`: the browser's own checks would
// hide those messages.
const props = defineProps<{
  task?: Task
  submitLabel: string
  cancelTo: string
  save: (values: TaskFormValues) => Promise<void>
}>()

const values = reactive<TaskFormValues>({
  title: props.task?.title ?? '',
  description: props.task?.description ?? '',
  ...(props.task ? { status: props.task.status } : {}),
})
const editing = computed(() => props.task !== undefined)
const issues = ref<readonly ValidationIssue[]>([])
const failure = ref<string>()
const processing = ref(false)

/** The field's messages (English from `lib/task.ts` or the API), translated. */
function errorFor(name: keyof TaskFormValues): string | undefined {
  const messages = issues.value
    .filter((issue) => issue.path === name)
    .map((issue) => translateMessage(issue.message))
  return messages.length > 0 ? messages.join(' ') : undefined
}

/** `aria-invalid` and `aria-describedby` for a field with an error. */
function fieldAria(name: keyof TaskFormValues) {
  return errorFor(name)
    ? { 'aria-invalid': true, 'aria-describedby': `task_${name}_error` }
    : { 'aria-invalid': undefined, 'aria-describedby': undefined }
}

async function submit() {
  if (processing.value) return
  failure.value = undefined
  issues.value = validateTaskForm(values)
  if (issues.value.length > 0) return

  processing.value = true
  try {
    await props.save({ ...values })
  } catch (error) {
    if (error instanceof ApiError && error.issues.length > 0) issues.value = error.issues
    else failure.value = errorMessageOf(error)
  } finally {
    processing.value = false
  }
}
</script>

<template>
  <form class="grid gap-4" novalidate @submit.prevent="submit">
    <ErrorMessage v-if="failure" :message="failure" />

    <div class="grid gap-2 text-sm font-medium text-foreground">
      <label for="task_title">
        {{ t('Task name') }} <span class="text-required" aria-hidden="true">*</span>
      </label>
      <input
        id="task_title"
        v-model="values.title"
        type="text"
        name="title"
        required
        :placeholder="t('e.g. Prepare project proposal')"
        :class="field('h-9 py-1')"
        v-bind="fieldAria('title')"
      />
      <p
        v-if="errorFor('title')"
        id="task_title_error"
        class="text-sm font-normal text-destructive"
      >
        {{ errorFor('title') }}
      </p>
    </div>

    <div class="grid gap-2 text-sm font-medium text-foreground">
      <label for="task_description">
        {{ t('Description') }}
        <span class="ml-1 text-xs font-normal text-muted-foreground">{{ t('Optional') }}</span>
      </label>
      <textarea
        id="task_description"
        v-model="values.description"
        name="description"
        rows="5"
        :placeholder="t('Add a few details to help you get started...')"
        :class="field('min-h-28 resize-y py-2')"
        v-bind="fieldAria('description')"
      />
      <p
        v-if="errorFor('description')"
        id="task_description_error"
        class="text-sm font-normal text-destructive"
      >
        {{ errorFor('description') }}
      </p>
    </div>

    <div v-if="editing" class="grid gap-2 text-sm font-medium text-foreground">
      <label for="task_status">{{ t('Status') }}</label>
      <div class="relative">
        <select
          id="task_status"
          v-model="values.status"
          name="status"
          :class="field('h-9 appearance-none pr-8')"
          v-bind="fieldAria('status')"
        >
          <option v-for="option in STATUS_OPTIONS" :key="option.value" :value="option.value">
            {{ translateMessage(option.label) }}
          </option>
        </select>
        <ChevronDown
          :size="16"
          class="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
      </div>
      <p
        v-if="errorFor('status')"
        id="task_status_error"
        class="text-sm font-normal text-destructive"
      >
        {{ errorFor('status') }}
      </p>
    </div>

    <div
      class="flex items-center justify-between gap-4 border-t pt-4 text-xs text-muted-foreground max-sm:flex-col max-sm:items-start"
    >
      <span><span class="text-required">*</span> {{ t('Required field') }}</span>
      <div class="flex items-center gap-2 self-end">
        <RouterLink :to="cancelTo" :class="button('outline', 'lg')" class="min-w-20">{{
          t('Cancel')
        }}</RouterLink>
        <button
          type="submit"
          :class="button('default', 'lg')"
          class="min-w-20"
          :disabled="processing"
        >
          <Check :size="16" aria-hidden="true" />
          {{ submitLabel }}
        </button>
      </div>
    </div>
  </form>
</template>
