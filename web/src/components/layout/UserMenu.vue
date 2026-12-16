<script setup lang="ts">
import { LogOut } from '@lucide/vue'
import { computed, shallowRef } from 'vue'

import ThemeSwitcher from '@/components/layout/ThemeSwitcher.vue'
import { t, tParts } from '@/i18n/messages'
import { type AuthClient, authClient } from '@/lib/auth'
import { button } from '@/lib/ui'

// The sidebar's account section: the theme choice, "Signed in as alice (admin)", and Sign out (ghost, not red, like
// the kmp web app). `admin` comes from the API (`GET /api/me`): the role is in its database.
const props = withDefaults(
  defineProps<{
    username: string
    admin?: boolean
    auth?: Pick<AuthClient, 'logout'>
  }>(),
  { admin: false, auth: () => authClient },
)

const parts = computed(() =>
  tParts(props.admin ? 'Signed in as {username} (admin)' : 'Signed in as {username}'),
)
const signingOut = shallowRef(false)

async function signOut() {
  signingOut.value = true
  try {
    await props.auth.logout()
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <div class="mt-8 border-t border-sidebar-border pt-3 md:absolute md:inset-x-3 md:bottom-4">
    <ThemeSwitcher class="mb-3" />
    <p class="mx-2 mb-2 truncate text-xs text-muted-foreground">
      {{ parts[0] }}<span class="font-medium">{{ username }}</span
      >{{ parts[1] }}
    </p>
    <button type="button" :class="button('ghost', 'block')" :disabled="signingOut" @click="signOut">
      <LogOut :size="16" aria-hidden="true" />
      {{ t('Sign out') }}
    </button>
  </div>
</template>
