import { mount } from '@vue/test-utils'
import { type Component, defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { routes } from './router'

/**
 * Mounts the app's routes at `path` with an in-memory history (pages, links, and redirects work as
 * in the browser). Mock `@/lib/api` in the test to control the data.
 */
export async function mountAt(path: string) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()
  const root: Component = defineComponent({ render: () => h(RouterView) })
  const wrapper = mount(root, { global: { plugins: [router] }, attachTo: document.body })
  return { wrapper, router }
}
