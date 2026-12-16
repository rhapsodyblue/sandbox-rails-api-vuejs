<script setup lang="ts">
import { Monitor, Moon, Sun } from '@lucide/vue'
import { nextTick, useTemplateRef } from 'vue'

import { t } from '@/i18n/messages'
import { setTheme, type Theme, theme } from '@/lib/theme'

// The theme choice in the sidebar's account section: System, Light, Dark as one segmented control
// (the design system's ThemeSwitcher). The options share the width by their labels (`flex-auto`), so
// システム fits the 256px sidebar. It is a radio group: Tab reaches the chosen option, the arrow
// keys move the choice, and it applies at once.
const OPTIONS = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
] as const satisfies readonly { value: Theme; label: string; icon: unknown }[]

const buttons = useTemplateRef<HTMLButtonElement[]>('option')

async function onKeydown(event: KeyboardEvent, index: number) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
  if (!step) return
  event.preventDefault()
  const next = (index + step + OPTIONS.length) % OPTIONS.length
  setTheme(OPTIONS[next]!.value)
  await nextTick()
  buttons.value?.[next]?.focus()
}
</script>

<template>
  <div
    role="radiogroup"
    :aria-label="t('Theme')"
    class="flex gap-0.5 rounded-lg border border-sidebar-border p-0.5"
  >
    <button
      v-for="(option, index) in OPTIONS"
      ref="option"
      :key="option.value"
      type="button"
      role="radio"
      :aria-checked="theme === option.value"
      :tabindex="theme === option.value ? 0 : -1"
      class="inline-flex h-7 min-w-0 flex-auto cursor-pointer items-center justify-center gap-1 rounded-md px-1.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-checked:bg-sidebar-accent aria-checked:text-sidebar-accent-foreground [&_svg]:shrink-0"
      @click="setTheme(option.value)"
      @keydown="onKeydown($event, index)"
    >
      <component :is="option.icon" :size="14" aria-hidden="true" />
      <span class="truncate">{{ t(option.label) }}</span>
    </button>
  </div>
</template>
