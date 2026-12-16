<script setup lang="ts">
// The form pages' heading (the design system's PageHeader): title and subtitle. No eyebrow: the
// kmp app's fixed "Task details" repeated what the title already says.
defineProps<{ title: string; subtitle: string }>()
</script>

<template>
  <div class="mb-6">
    <h1 class="text-2xl font-semibold tracking-tight text-brand">{{ title }}</h1>
    <p class="mt-1 text-sm text-muted-foreground">{{ subtitle }}</p>
  </div>
</template>
