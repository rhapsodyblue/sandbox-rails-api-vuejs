<script setup lang="ts">
import { ArrowLeft } from '@lucide/vue'

defineProps<{ to: string; label: string }>()
</script>

<!-- The design system's link: an underline on hover, without changing its color. -->
<template>
  <RouterLink
    :to="to"
    class="mb-6 inline-flex items-center gap-1.5 text-xs text-muted-foreground underline-offset-4 hover:underline"
  >
    <ArrowLeft :size="16" aria-hidden="true" />
    {{ label }}
  </RouterLink>
</template>
