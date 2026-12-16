<script setup lang="ts">
import { Trash } from '@lucide/vue'

import { t } from '@/i18n/messages'
import type { Task } from '@/lib/api'
import { requestConfirm } from '@/lib/confirm'
import { button } from '@/lib/ui'

// `icon`: the list row's trash button. `button`: "Delete" on the detail page, the same solid red
// as the confirm dialog's Delete (lighter on hover, like Todoist). Asks for
// confirmation, then emits `confirm`; the page deletes the task.
const props = withDefaults(
  defineProps<{
    task: Pick<Task, 'id' | 'title'>
    variant?: 'icon' | 'button'
    disabled?: boolean
  }>(),
  { variant: 'button', disabled: false },
)
const emit = defineEmits<{ confirm: [] }>()

async function onClick() {
  const confirmed = await requestConfirm({
    title: t('Delete task?'),
    message: t('Delete “{title}”? This action cannot be undone.', { title: props.task.title }),
    confirmLabel: t('Delete task'),
  })
  if (confirmed) emit('confirm')
}
</script>

<template>
  <button
    type="button"
    :class="
      variant === 'icon' ? button('ghost', 'icon') : `${button('destructiveSolid', 'lg')} min-w-20`
    "
    :aria-label="t('Delete {title}', { title: task.title })"
    :disabled="disabled"
    @click="onClick"
  >
    <Trash :size="16" aria-hidden="true" />
    <template v-if="variant === 'button'">{{ t('Delete') }}</template>
  </button>
</template>
