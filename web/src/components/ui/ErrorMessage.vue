<script setup lang="ts">
import AlertMessage from './AlertMessage.vue'
import { t, translateMessage } from '@/i18n/messages'
import { button } from '@/lib/ui'

// An error alert with an optional Retry button (loads the page's data again).
withDefaults(
  defineProps<{
    /** English (from `errorMessageOf`, for example), translated here. */
    message?: string
    retryable?: boolean
    retrying?: boolean
  }>(),
  { message: 'An unexpected error occurred. Please try again.' },
)
const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <AlertMessage>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <span>{{ translateMessage(message) }}</span>
      <button
        v-if="retryable"
        type="button"
        :class="button('outline', 'sm')"
        :disabled="retrying"
        @click="emit('retry')"
      >
        {{ t('Retry') }}
      </button>
    </div>
  </AlertMessage>
</template>
