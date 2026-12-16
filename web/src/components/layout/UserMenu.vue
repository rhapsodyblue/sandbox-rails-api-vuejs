<script setup lang="ts">
import { ChevronsUpDown, LogOut } from '@lucide/vue'
import { computed, inject, onBeforeUnmount, shallowRef, useId, useTemplateRef, watch } from 'vue'
import { routeLocationKey } from 'vue-router'

import ThemeSwitcher from '@/components/layout/ThemeSwitcher.vue'
import { t, tParts } from '@/i18n/messages'
import { type AuthClient, authClient } from '@/lib/auth'
import { sidebarCollapsed } from '@/lib/sidebar'
import { ACCOUNT_BUTTON, AVATAR, button, MENU_PANEL } from '@/lib/ui'

// The sidebar's account menu, like Todoist's: a button with the avatar and the username at the
// bottom of the sidebar (the avatar alone at the right of the top bar below 768px) opens a panel
// with "Logged in as alice (admin)", the theme choice, and Log out (ghost, not red, like the kmp
// web app). `admin` comes from the API (`GET /api/me`): the role is in its database.
//
// The panel is a disclosure, not a `role="menu"`: it holds a radio group, so Tab moves through it.
// A click outside, Escape (which returns the focus to the button), and a page change close it;
// choosing a theme leaves it open so the change shows at once.
const props = withDefaults(
  defineProps<{
    username: string
    admin?: boolean
    auth?: Pick<AuthClient, 'logout'>
  }>(),
  { admin: false, auth: () => authClient },
)

const parts = computed(() =>
  tParts(props.admin ? 'Logged in as {username} (admin)' : 'Logged in as {username}'),
)
const open = shallowRef(false)
const signingOut = shallowRef(false)
const panelId = useId()
const root = useTemplateRef<HTMLElement>('root')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')

function onPointerDown(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) open.value = false
}

function closeAndFocus() {
  open.value = false
  trigger.value?.focus()
}

watch(open, (isOpen) => {
  if (isOpen) document.addEventListener('pointerdown', onPointerDown)
  else document.removeEventListener('pointerdown', onPointerDown)
})
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerDown))

// The layout stays mounted across pages, so close the menu when the page changes. Tests mount it
// without a router.
const route = inject(routeLocationKey, null)
watch(
  () => route?.fullPath,
  () => (open.value = false),
)

// Closing the sidebar hides the menu with it.
watch(sidebarCollapsed, (collapsed) => {
  if (collapsed) open.value = false
})

async function signOut() {
  open.value = false
  signingOut.value = true
  try {
    await props.auth.logout()
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <div
    ref="root"
    class="max-md:absolute max-md:top-2.5 max-md:right-4 md:absolute md:inset-x-3 md:bottom-4 md:border-t md:border-sidebar-border md:pt-3"
    @keydown.esc="closeAndFocus"
  >
    <div
      v-if="open"
      :id="panelId"
      :class="MENU_PANEL"
      class="absolute z-50 max-md:top-full max-md:right-0 max-md:mt-2 max-md:w-64 md:inset-x-0 md:bottom-full md:mb-2"
    >
      <p class="truncate px-2 py-1.5 text-xs text-muted-foreground">
        {{ parts[0] }}<span class="font-medium text-popover-foreground">{{ username }}</span
        >{{ parts[1] }}
      </p>
      <hr class="-mx-1.5 my-1.5 border-border" />
      <p class="px-2 pt-0.5 pb-1.5 text-xs font-medium text-muted-foreground" aria-hidden="true">
        {{ t('Theme') }}
      </p>
      <ThemeSwitcher />
      <hr class="-mx-1.5 my-1.5 border-border" />
      <button
        type="button"
        :class="button('ghost', 'block')"
        :disabled="signingOut"
        @click="signOut"
      >
        <LogOut :size="16" aria-hidden="true" />
        {{ t('Log out') }}
      </button>
    </div>
    <button
      ref="trigger"
      type="button"
      :class="ACCOUNT_BUTTON"
      :aria-label="t('Account menu')"
      :aria-expanded="open"
      :aria-controls="open ? panelId : undefined"
      @click="open = !open"
    >
      <span :class="AVATAR" aria-hidden="true">{{ username.charAt(0) }}</span>
      <span class="min-w-0 flex-1 truncate text-left max-md:hidden">{{ username }}</span>
      <ChevronsUpDown
        :size="16"
        class="shrink-0 text-muted-foreground max-md:hidden"
        aria-hidden="true"
      />
    </button>
  </div>
</template>
