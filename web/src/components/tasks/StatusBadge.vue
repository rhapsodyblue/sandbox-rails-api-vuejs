<script setup lang="ts">
import { computed } from 'vue'

import { tParts, translateMessage } from '@/i18n/messages'
import type { TaskStatus } from '@/lib/api'
import { STATUS_LABELS } from '@/lib/task'

// The status's label, read out as "Status: To do" (Task Manager design system). Colors are the
// design system's badge variants: neutral, attention, positive, with this app's stronger colors
// (theme.css) and a roomier 24px × 10px padding instead of 20px × 8px.
const props = defineProps<{ status: TaskStatus }>()

const COLORS: Record<TaskStatus, string> = {
  TODO: 'bg-neutral-bg text-neutral-fg',
  IN_PROGRESS: 'bg-attention-bg text-attention-fg',
  DONE: 'bg-positive-bg text-positive-fg',
}

const parts = computed(() => tParts('Status: {status}'))
const label = computed(() => translateMessage(STATUS_LABELS[props.status]))
</script>

<template>
  <span
    class="inline-flex h-6 w-fit shrink-0 items-center justify-center rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap"
    :class="COLORS[props.status]"
  >
    <!-- No whitespace between the parts: "Status: " already ends in one. -->
    <span v-if="parts[0]" class="sr-only">{{ parts[0] }}</span>{{ label
    }}<span v-if="parts[1]" class="sr-only">{{ parts[1] }}</span>
  </span>
</template>
