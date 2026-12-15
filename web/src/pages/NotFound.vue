<script setup lang="ts">
import { ListTodo } from '@lucide/vue'

import { t } from '@/i18n/messages'
import { usePageTitle } from '@/lib/title'
import { button } from '@/lib/ui'

// Unknown URLs, without the sidebar (from the kmp web app's NotFoundPage).
usePageTitle(() => t('Page not found'))
</script>

<template>
  <section class="flex min-h-[50vh] flex-col items-center justify-center px-6 text-center">
    <div
      class="mb-3 grid size-11 place-items-center rounded-xl bg-secondary text-secondary-foreground"
    >
      <ListTodo :size="22" aria-hidden="true" />
    </div>
    <h1 class="mb-2 text-2xl font-semibold tracking-tight text-brand">{{ t('Page not found') }}</h1>
    <p class="mb-4 text-sm text-muted-foreground">
      {{ t('We couldn’t find the page you were looking for.') }}
    </p>
    <RouterLink to="/" :class="button('default', 'lg')">{{ t('Return to tasks') }}</RouterLink>
  </section>
</template>
