import { createRouter, createWebHistory } from 'vue-router'

import TasksIndex from './pages/TasksIndex.vue'

export const APP_NAME = 'Task Manager'

declare module 'vue-router' {
  interface RouteMeta {
    /** The page name in `<title>` ("Tasks · Task Manager"). */
    title?: string
  }
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/', name: 'tasks', component: TasksIndex, meta: { title: 'Tasks' } }],
})

/** `<title>`: "page name · Task Manager" (Task Manager design system), or the app name alone. */
export function documentTitle(page?: string): string {
  return page ? `${page} · ${APP_NAME}` : APP_NAME
}

router.afterEach((to) => {
  document.title = documentTitle(to.meta.title)
})
