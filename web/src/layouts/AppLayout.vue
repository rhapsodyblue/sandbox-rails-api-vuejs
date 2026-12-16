<script setup lang="ts">
import { ListTodo } from '@lucide/vue'

import AppMark from '@/components/layout/AppMark.vue'
import UserMenu from '@/components/layout/UserMenu.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { t } from '@/i18n/messages'
import { getMe } from '@/lib/api'
import { useAsyncData } from '@/lib/async'
import { authClient } from '@/lib/auth'
import { APP_NAME } from '@/lib/title'

// The design system's AppShell: a 256px sidebar from 768px up, a top bar below that, with the
// account menu (the theme choice and Log out) at the bottom of the sidebar or the right of the top bar. The username shows from the token at once; whether the user is an
// admin comes from the API.
const username = authClient.getUsername()
const { data: me } = useAsyncData(getMe)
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
      <nav class="mt-6 max-md:absolute max-md:top-2.5 max-md:right-15 max-md:mt-0">
        <!-- Tasks is the only section, so it is current on every page in this layout (like the kmp
             web app), not only on the list as RouterLink would mark it. -->
        <RouterLink v-slot="{ href, navigate }" to="/" custom>
          <a
            :href="href"
            aria-current="page"
            class="flex h-8 items-center gap-2 rounded-md px-2 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground"
            @click="navigate"
          >
            <ListTodo :size="16" aria-hidden="true" />
            {{ t('Tasks') }}
          </a>
        </RouterLink>
      </nav>
      <UserMenu
        v-if="me?.username ?? username"
        :username="me?.username ?? username ?? ''"
        :admin="me?.admin"
      />
    </aside>
    <main class="min-h-screen md:ml-64">
      <slot />
    </main>
    <ConfirmDialog />
  </div>
</template>
