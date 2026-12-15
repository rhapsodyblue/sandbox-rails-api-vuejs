<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AppMark from '@/components/layout/AppMark.vue'
import AlertMessage from '@/components/ui/AlertMessage.vue'
import { t, translateMessage } from '@/i18n/messages'
import { type AuthClient, authClient } from '@/lib/auth'
import { SESSION_EXPIRED_MESSAGE } from '@/lib/errors'
import { safeReturnTo, type SignInReason } from '@/lib/guard'
import { usePageTitle } from '@/lib/title'
import { button } from '@/lib/ui'

// `/sign-in`, without the sidebar: the design system's SignInCard (from the kmp web app's login
// page). "Sign in" goes to Keycloak, which shows the form and comes back to `returnTo`.
const props = withDefaults(
  defineProps<{ auth?: Pick<AuthClient, 'isAuthenticated' | 'login'> }>(),
  {
    auth: () => authClient,
  },
)
usePageTitle(() => t('Sign in'))

const route = useRoute()
const router = useRouter()
const returnTo = computed(() => safeReturnTo(route.query.returnTo))
const redirecting = ref(false)
const failed = ref(false)

const ALERTS: Record<SignInReason, string> = {
  expired: SESSION_EXPIRED_MESSAGE,
  unavailable: 'Could not reach the sign-in service. Please try again later.',
}
const alert = computed(() =>
  failed.value ? ALERTS.unavailable : ALERTS[route.query.reason as SignInReason],
)

// Already signed in (the back button, for example): go on.
if (props.auth.isAuthenticated() && route.query.reason !== 'expired') {
  void router.replace(returnTo.value)
}

async function signIn() {
  redirecting.value = true
  failed.value = false
  try {
    await props.auth.login(returnTo.value)
  } catch {
    failed.value = true
    redirecting.value = false
  }
}
</script>

<template>
  <main class="grid min-h-screen place-items-center px-6 py-12">
    <section
      class="w-full max-w-sm rounded-xl bg-card p-8 text-card-foreground shadow-(--ring-card)"
    >
      <div class="mb-6"><AppMark large /></div>
      <h1 class="text-2xl font-semibold tracking-tight text-brand">
        {{ t('Sign in to Task Manager') }}
      </h1>
      <p class="mt-2 text-sm leading-6 text-muted-foreground">
        {{ t('Continue to Keycloak to sign in.') }}
      </p>
      <div v-if="alert" class="mt-4">
        <AlertMessage>{{ translateMessage(alert) }}</AlertMessage>
      </div>
      <button
        type="button"
        :class="button('default', 'lg')"
        class="mt-6 w-full justify-center"
        :disabled="redirecting"
        @click="signIn"
      >
        {{ t('Sign in') }}
      </button>
    </section>
  </main>
</template>
