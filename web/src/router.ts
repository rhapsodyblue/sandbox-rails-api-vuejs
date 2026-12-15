import { createRouter, createWebHistory } from 'vue-router'

import NotFound from './pages/NotFound.vue'
import TaskEdit from './pages/TaskEdit.vue'
import TaskNew from './pages/TaskNew.vue'
import TaskShow from './pages/TaskShow.vue'
import TasksIndex from './pages/TasksIndex.vue'

declare module 'vue-router' {
  interface RouteMeta {
    /** Without the sidebar (the unknown-URL page). */
    bare?: boolean
  }
}

// Each page sets its own `<title>` (`usePageTitle`), since some depend on the loaded task.
export const routes = [
  { path: '/', name: 'tasks', component: TasksIndex },
  { path: '/tasks/new', name: 'new-task', component: TaskNew },
  { path: '/tasks/:id', name: 'task', component: TaskShow, props: true },
  { path: '/tasks/:id/edit', name: 'edit-task', component: TaskEdit, props: true },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFound, meta: { bare: true } },
]

export const router = createRouter({ history: createWebHistory(), routes })
