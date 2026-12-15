import { shallowRef, type ShallowRef } from 'vue'

export type AsyncData<T> = {
  data: ShallowRef<T | undefined>
  error: ShallowRef<unknown>
  loading: ShallowRef<boolean>
  /** Loads again (Retry), keeping the current data until the new data arrives. */
  reload: () => Promise<void>
}

/** Loads `loader()` now and on `reload()`. The pages show `data`, `error`, or a skeleton. */
export function useAsyncData<T>(loader: () => Promise<T>): AsyncData<T> {
  const data = shallowRef<T>()
  const error = shallowRef<unknown>()
  const loading = shallowRef(false)

  async function reload() {
    loading.value = true
    try {
      data.value = await loader()
      error.value = undefined
    } catch (caught) {
      error.value = caught
    } finally {
      loading.value = false
    }
  }

  void reload()
  return { data, error, loading, reload }
}
