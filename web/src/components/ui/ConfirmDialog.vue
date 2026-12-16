<script setup lang="ts">
import { ref, watch } from 'vue'

import { t } from '@/i18n/messages'
import { pendingConfirm } from '@/lib/confirm'
import { button } from '@/lib/ui'

// The confirmation dialog of requestConfirm() (lib/confirm.ts), mounted once in AppLayout.
// Ported from sandbox-rails-vuejs-inertia. Styled after Todoist's delete dialog for legibility,
// in dark mode especially: a bold title, the message in the text color rather than muted gray, a
// outlined Cancel (like the form's), a solid red Delete, no footer band, and no focus outline around the dialog itself
// (the focused button shows its ring). A click on the backdrop cancels: the padding sits on the
// form, so a click whose target is the <dialog> itself landed outside the box.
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

function onClick(event: MouseEvent) {
  if (event.target === dialog.value) dialog.value.close('cancel')
}
</script>

<template>
  <dialog
    id="confirm-dialog"
    ref="dialog"
    role="alertdialog"
    aria-labelledby="confirm-dialog-title"
    aria-describedby="confirm-dialog-message"
    class="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl bg-popover p-0 text-left whitespace-normal text-popover-foreground shadow-(--shadow-2) transition-[opacity,scale,display,overlay] transition-discrete duration-100 outline-none not-open:scale-95 not-open:opacity-0 backdrop:bg-overlay backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-100 not-open:backdrop:opacity-0 motion-reduce:transition-none starting:open:scale-95 starting:open:opacity-0 starting:open:backdrop:opacity-0"
    @close="onClose"
    @click="onClick"
  >
    <form method="dialog" class="grid gap-5 p-5">
      <div class="grid gap-2">
        <h2 id="confirm-dialog-title" class="text-base font-semibold">
          {{ pendingConfirm?.title }}
        </h2>
        <p id="confirm-dialog-message" class="text-sm leading-6 break-words">
          {{ pendingConfirm?.message }}
        </p>
      </div>
      <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="submit"
          value="cancel"
          :class="button('outline', 'lg')"
          class="min-w-20"
          autofocus
        >
          {{ t('Cancel') }}
        </button>
        <button
          type="submit"
          value="confirm"
          :class="button('destructiveSolid', 'lg')"
          class="min-w-20"
        >
          {{ pendingConfirm?.confirmLabel }}
        </button>
      </div>
    </form>
  </dialog>
</template>
