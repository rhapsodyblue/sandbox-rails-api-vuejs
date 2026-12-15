<script setup lang="ts">
import { ArrowLeft } from '@lucide/vue'

defineProps<{ to: string; label: string }>()
</script>

<template>
  <RouterLink
    :to="to"
    class="mb-6 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary"
  >
    <ArrowLeft :size="16" aria-hidden="true" />
    {{ label }}
  </RouterLink>
</template>
