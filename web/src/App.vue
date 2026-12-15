<script setup lang="ts">
import AppLayout from './layouts/AppLayout.vue'
</script>

<template>
  <RouterView v-slot="{ Component, route }">
    <component :is="Component" v-if="route.meta.bare" />
    <!-- A task page's `key` remounts it for another task id. -->
    <AppLayout v-else>
      <component :is="Component" :key="route.path" />
    </AppLayout>
  </RouterView>
</template>
