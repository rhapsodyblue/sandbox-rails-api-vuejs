<script setup lang="ts">
import { t } from '@/i18n/messages'

defineProps<{ title: string; subtitle: string }>()
</script>

<template>
  <div class="mb-5">
    <div class="mb-1 text-xs font-medium tracking-[0.6px] text-muted-foreground uppercase">
      {{ t('Task details') }}
    </div>
    <h1 class="text-2xl font-semibold tracking-tight text-brand">{{ title }}</h1>
    <p class="mt-1 text-sm text-muted-foreground">{{ subtitle }}</p>
  </div>
</template>
