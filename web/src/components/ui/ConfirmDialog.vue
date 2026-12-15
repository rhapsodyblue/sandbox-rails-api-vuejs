<script setup lang="ts">
import { ref, watch } from 'vue'

import { t } from '@/i18n/messages'
import { pendingConfirm } from '@/lib/confirm'
import { button } from '@/lib/ui'

// The confirmation dialog of requestConfirm() (lib/confirm.ts), mounted once in AppLayout.
// Ported from sandbox-rails-vuejs-inertia, styled like the kmp web app's delete dialog.
const dialog = ref<HTMLDialogElement>()

watch(pendingConfirm, (request) => {
  if (request && dialog.value && !dialog.value.open) {
    dialog.value.returnValue = ''
    dialog.value.showModal()
  }
})

function onClose() {
  const request = pendingConfirm.value
  pendingConfirm.value = null
  request?.resolve(dialog.value?.returnValue === 'confirm')
}
</script>

<template>
  <dialog
    id="confirm-dialog"
    ref="dialog"
    role="alertdialog"
    aria-labelledby="confirm-dialog-title"
    aria-describedby="confirm-dialog-message"
    class="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl bg-popover p-4 text-left whitespace-normal text-popover-foreground shadow-(--shadow-2) transition-[opacity,scale,display,overlay] transition-discrete duration-100 not-open:scale-95 not-open:opacity-0 backdrop:bg-overlay backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-100 not-open:backdrop:opacity-0 motion-reduce:transition-none starting:open:scale-95 starting:open:opacity-0 starting:open:backdrop:opacity-0"
    @close="onClose"
  >
    <form method="dialog" class="grid gap-4">
      <div class="grid gap-1.5">
        <h2 id="confirm-dialog-title" class="text-base font-medium">
          {{ pendingConfirm?.title }}
        </h2>
        <p id="confirm-dialog-message" class="text-sm break-words text-muted-foreground">
          {{ pendingConfirm?.message }}
        </p>
      </div>
      <div
        class="-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end"
      >
        <button type="submit" value="cancel" :class="button('outline')" autofocus>
          {{ t('Cancel') }}
        </button>
        <button type="submit" value="confirm" :class="button('destructive')">
          {{ pendingConfirm?.confirmLabel }}
        </button>
      </div>
    </form>
  </dialog>
</template>
