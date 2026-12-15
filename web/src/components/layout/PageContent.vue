<script setup lang="ts">
// The page's width: narrow for forms and details, wide for the list (from the kmp web app).
defineProps<{ narrow?: boolean }>()
</script>

<template>
  <section
    class="mx-auto w-full pt-10 pb-6 max-md:px-4 max-md:pt-6"
    :class="narrow ? 'max-w-[816px] px-6' : 'max-w-[1168px] px-6'"
  >
    <slot />
  </section>
</template>
