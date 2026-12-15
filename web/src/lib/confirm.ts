import { shallowRef } from 'vue'

// A styled replacement for window.confirm, ported from sandbox-rails-vuejs-inertia. ConfirmDialog
// (mounted once in AppLayout) shows the pending request. Texts are already translated.

export type ConfirmOptions = {
  title: string
  message: string
  confirmLabel: string
}

type PendingConfirm = ConfirmOptions & { resolve: (confirmed: boolean) => void }

export const pendingConfirm = shallowRef<PendingConfirm | null>(null)

/** Resolves to true when the user confirms, false when they cancel or press Escape. */
export function requestConfirm(options: ConfirmOptions): Promise<boolean> {
  pendingConfirm.value?.resolve(false)
  return new Promise((resolve) => {
    pendingConfirm.value = { ...options, resolve }
  })
}
