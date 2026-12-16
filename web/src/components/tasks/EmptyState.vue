<script setup lang="ts">
import { ListTodo, Plus } from '@lucide/vue'

import { t } from '@/i18n/messages'
import { button } from '@/lib/ui'
</script>

<template>
  <div class="flex min-h-56 flex-col items-center justify-center p-8 text-center">
    <ListTodo :size="32" class="mb-3 text-muted-foreground" aria-hidden="true" />
    <h2 class="mb-1 text-base font-medium">{{ t('No tasks yet') }}</h2>
    <p class="mb-4 text-sm text-muted-foreground">{{ t('Create a task to get started.') }}</p>
    <RouterLink to="/tasks/new" :class="button('outline')">
      <Plus :size="16" aria-hidden="true" />
      {{ t('Create task (empty state)') }}
    </RouterLink>
  </div>
</template>
