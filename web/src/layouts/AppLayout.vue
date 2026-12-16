<script setup lang="ts">
import { ListTodo, PanelLeftClose, PanelLeftOpen } from '@lucide/vue'
import { computed, nextTick, useId, useTemplateRef, watch } from 'vue'

import AppMark from '@/components/layout/AppMark.vue'
import SidebarResizer from '@/components/layout/SidebarResizer.vue'
import UserMenu from '@/components/layout/UserMenu.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { t } from '@/i18n/messages'
import { getMe } from '@/lib/api'
import { useAsyncData } from '@/lib/async'
import { authClient } from '@/lib/auth'
import { sidebarCollapsed, sidebarShortcutLabel, toggleSidebar } from '@/lib/sidebar'
import { APP_NAME } from '@/lib/title'
import { button } from '@/lib/ui'

// The design system's AppShell: a sidebar from 768px up, a top bar below that, with the account
// menu (the theme choice and Log out) at the bottom of the sidebar or the right of the top bar.
// The username shows from the token at once; whether the user is an admin comes from the API.
//
// From 768px up the sidebar can be closed (lib/sidebar.ts: a button, Ctrl+B / ⌘B), which hides it
// whole like Todoist's and shows an open button at the top left, and resized by dragging its edge
// (SidebarResizer). Its width is `--sidebar-width`; `sidebar-collapsed:` styles the closed state.
// Closed, it is `invisible` once it has slid out, so Tab and screen readers skip it.
const username = authClient.getUsername()
const { data: me } = useAsyncData(getMe)

const sidebarId = useId()
const closeButton = useTemplateRef<HTMLButtonElement>('closeButton')
const openButton = useTemplateRef<HTMLButtonElement>('openButton')
const shortcut = computed(() => sidebarShortcutLabel())

// The focus would be lost in a sidebar that closes, or on the open button that disappears: move
// it to the other button. A change from elsewhere (another tab, Ctrl+B while typing in the page)
// leaves it where it is.
watch(sidebarCollapsed, async (collapsed) => {
  const active = document.activeElement
  const aside = document.getElementById(sidebarId)
  // The browser may already have moved the focus off the open button as it was hidden.
  const lost = collapsed
    ? aside?.contains(active)
    : active === openButton.value || active === document.body || active === null
  if (!lost) return
  await nextTick()
  ;(collapsed ? openButton.value : closeButton.value)?.focus()
})
</script>

<template>
  <div class="min-h-screen">
    <aside
      :id="sidebarId"
      class="relative border-b border-sidebar-border bg-sidebar px-4 py-3 text-sidebar-foreground motion-reduce:transition-none md:fixed md:inset-y-0 md:left-0 md:z-30 md:w-(--sidebar-width) md:border-r md:border-b-0 md:px-3 md:py-4 md:transition-[translate,visibility] md:duration-200 md:sidebar-collapsed:invisible md:sidebar-collapsed:-translate-x-full"
    >
      <div class="flex items-center gap-2">
        <RouterLink
          to="/"
          class="inline-flex min-w-0 items-center gap-2 text-base font-semibold tracking-tight text-brand md:px-2"
        >
          <AppMark />
          <span class="truncate">{{ APP_NAME }}</span>
        </RouterLink>
        <button
          ref="closeButton"
          type="button"
          :class="button('ghost', 'icon')"
          class="ml-auto text-muted-foreground max-md:hidden"
          :aria-label="t('Close sidebar')"
          :title="`${t('Close sidebar')} (${shortcut})`"
          :aria-controls="sidebarId"
          aria-expanded="true"
          @click="toggleSidebar"
        >
          <PanelLeftClose :size="16" aria-hidden="true" />
        </button>
      </div>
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
      <SidebarResizer :controls="sidebarId" />
    </aside>
    <!-- A wrapper shows it: the button's own classes include `inline-flex`. -->
    <div class="fixed top-3 left-3 z-20 hidden md:sidebar-collapsed:block">
      <button
        ref="openButton"
        type="button"
        :class="button('ghost', 'icon')"
        class="text-muted-foreground"
        :aria-label="t('Open sidebar')"
        :title="`${t('Open sidebar')} (${shortcut})`"
        :aria-controls="sidebarId"
        aria-expanded="false"
        @click="toggleSidebar"
      >
        <PanelLeftOpen :size="16" aria-hidden="true" />
      </button>
    </div>
    <main
      class="min-h-screen motion-reduce:transition-none md:ml-(--sidebar-width) md:transition-[margin-left,padding-left] md:duration-200 md:sidebar-collapsed:ml-0 md:sidebar-collapsed:pl-12"
    >
      <slot />
    </main>
    <ConfirmDialog />
  </div>
</template>
