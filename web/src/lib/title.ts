import { watchEffect } from 'vue'

export const APP_NAME = 'Task Manager'

/** `<title>`: "page name · Task Manager" (Task Manager design system), or the app name alone. */
export function documentTitle(page?: string): string {
  return page ? `${page} · ${APP_NAME}` : APP_NAME
}

/** Keeps `<title>` on the page name `page()` returns (the app name alone for none). */
export function usePageTitle(page: () => string | undefined): void {
  watchEffect(() => {
    document.title = documentTitle(page())
  })
}
