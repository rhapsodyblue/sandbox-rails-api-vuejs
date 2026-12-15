<script setup lang="ts">
import { Mountain } from '@lucide/vue'

// The app mark from the design system: a rounded square filled with the brand gradient (blue-700
// to sky-blue at 135°) and Lucide's "mountain" in white with a 3px stroke, half the square's size.
// `large` is the sign-in card's 44px mark; the sidebar's is 28px.
defineProps<{ large?: boolean }>()
</script>

<template>
  <span
    class="grid shrink-0 place-items-center bg-linear-135 from-blue-700 to-sky-blue text-brand-foreground"
    :class="large ? 'size-11 rounded-xl' : 'size-7 rounded-lg'"
    aria-hidden="true"
  >
    <Mountain :size="large ? 22 : 14" :stroke-width="3" />
  </span>
</template>
