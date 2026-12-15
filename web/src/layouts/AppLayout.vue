<script setup lang="ts">
import { ListTodo } from '@lucide/vue'

import AppMark from '@/components/layout/AppMark.vue'
import { APP_NAME } from '@/router'

// The design system's AppShell: a 256px sidebar from 768px up, a top bar below that. The account
// section (signed-in user and Sign out) comes with authentication in Phase 4.
</script>

<template>
  <div class="min-h-screen">
    <aside
      class="relative border-b border-sidebar-border bg-sidebar px-4 py-3 text-sidebar-foreground md:fixed md:inset-y-0 md:left-0 md:w-64 md:border-r md:border-b-0 md:px-3 md:py-4"
    >
      <RouterLink
        to="/"
        class="inline-flex items-center gap-2 text-base font-semibold tracking-tight text-brand md:px-2"
      >
        <AppMark />
        <span>{{ APP_NAME }}</span>
      </RouterLink>
      <nav class="mt-6 max-md:absolute max-md:top-2.5 max-md:right-4 max-md:mt-0">
        <RouterLink
          to="/"
          class="flex h-8 items-center gap-2 rounded-md px-2 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground"
        >
          <ListTodo :size="16" aria-hidden="true" />
          Tasks
        </RouterLink>
      </nav>
    </aside>
    <main class="min-h-screen md:ml-64">
      <slot />
    </main>
  </div>
</template>
