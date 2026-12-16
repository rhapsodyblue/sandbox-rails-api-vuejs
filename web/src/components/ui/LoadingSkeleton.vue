<script setup lang="ts">
import { t } from '@/i18n/messages'

// Placeholder lines while the page's data loads, read out as "Loading…".
withDefaults(defineProps<{ lines?: number }>(), { lines: 3 })
</script>

<template>
  <div role="status" class="grid gap-3 p-5">
    <span class="sr-only">{{ t('Loading…') }}</span>
    <div
      v-for="line in lines"
      :key="line"
      aria-hidden="true"
      class="h-4 animate-pulse rounded-md bg-border motion-reduce:animate-none"
      :class="line === lines ? 'w-2/5' : 'w-full'"
    />
  </div>
</template>
