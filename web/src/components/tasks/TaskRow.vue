<script setup lang="ts">
import DeleteTaskButton from './DeleteTaskButton.vue'
import StatusBadge from './StatusBadge.vue'
import type { Task } from '@/lib/api'

defineProps<{ task: Task; deleting?: boolean }>()
const emit = defineEmits<{ delete: [] }>()
</script>

<template>
  <tr :id="`task_${task.id}`" class="border-b transition-colors hover:bg-muted/50">
    <td class="max-w-0 py-2 pr-2 pl-4 align-middle">
      <RouterLink :to="`/tasks/${task.id}`" class="grid gap-0.5">
        <strong class="truncate font-medium text-foreground hover:text-primary">{{
          task.title
        }}</strong>
        <span v-if="task.description" class="truncate text-xs text-muted-foreground">{{
          task.description
        }}</span>
      </RouterLink>
    </td>
    <td class="p-2 align-middle whitespace-nowrap">
      <StatusBadge :status="task.status" />
    </td>
    <td class="py-2 pr-4 pl-2 text-right align-middle whitespace-nowrap">
      <DeleteTaskButton
        :task="task"
        variant="icon"
        :disabled="deleting"
        @confirm="emit('delete')"
      />
    </td>
  </tr>
</template>
