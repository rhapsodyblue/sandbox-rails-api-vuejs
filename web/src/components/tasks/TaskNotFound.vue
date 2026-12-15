<script setup lang="ts">
import BackLink from '@/components/layout/BackLink.vue'
import PageContent from '@/components/layout/PageContent.vue'
import AlertMessage from '@/components/ui/AlertMessage.vue'
import { t } from '@/i18n/messages'
</script>

<template>
  <PageContent narrow>
    <BackLink to="/" :label="t('Back to tasks')" />
    <AlertMessage>{{ t('Task not found.') }}</AlertMessage>
  </PageContent>
</template>
