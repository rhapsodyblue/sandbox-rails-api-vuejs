<script setup lang="ts">
import AppLayout from './layouts/AppLayout.vue'
</script>

<template>
  <RouterView v-slot="{ Component, route }">
    <!-- Nothing until the first navigation resolves (it waits for Keycloak): the layout would ask
         the API for the user before there is a token. -->
    <template v-if="Component">
      <component :is="Component" v-if="route.meta.bare" />
      <!-- A task page's `key` remounts it for another task id. -->
      <AppLayout v-else>
        <component :is="Component" :key="route.path" />
      </AppLayout>
    </template>
  </RouterView>
</template>
