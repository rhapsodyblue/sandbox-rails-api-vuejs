<script setup lang="ts">
import DeleteTaskButton from './DeleteTaskButton.vue'
import StatusBadge from './StatusBadge.vue'
import type { Task } from '@/lib/api'

defineProps<{ task: Task; deleting?: boolean }>()
const emit = defineEmits<{ delete: [] }>()
</script>

<!--
  A row of the task list, like the lists of the Claude and Todoist apps: the whole row opens the
  task (the title link's ::after covers the row), hovering it fills it with neutral gray (the
  sidebar's hover color) without changing the text, and the keyboard focus rings the whole row.
  The delete button sits above the link.
-->
<template>
  <tr
    :id="`task_${task.id}`"
    class="relative border-b transition-colors hover:bg-sidebar-accent has-[a:focus-visible]:bg-sidebar-accent"
  >
    <td class="max-w-0 py-2 pr-2 pl-4 align-middle">
      <RouterLink
        :to="`/tasks/${task.id}`"
        class="grid gap-0.5 outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
      >
        <strong class="truncate font-medium text-foreground">{{ task.title }}</strong>
        <span v-if="task.description" class="truncate text-xs text-muted-foreground">{{
          task.description
        }}</span>
      </RouterLink>
    </td>
    <td class="p-2 align-middle whitespace-nowrap">
      <StatusBadge :status="task.status" />
    </td>
    <td class="py-2 pr-4 pl-2 text-right align-middle whitespace-nowrap">
      <span class="relative z-10 inline-flex">
        <DeleteTaskButton
          :task="task"
          variant="icon"
          :disabled="deleting"
          @confirm="emit('delete')"
        />
      </span>
    </td>
  </tr>
</template>
