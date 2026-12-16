<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'

import { t } from '@/i18n/messages'
import {
  previewSidebarWidth,
  setSidebarWidth,
  SIDEBAR_WIDTH,
  sidebarWidth,
  toggleSidebar,
} from '@/lib/sidebar'

// The sidebar's right edge, dragged to change its width like Claude Code's sidebar (200 to 400px).
// It is a WAI-ARIA window splitter: Tab stops on it, the arrow keys move it by 16px, Home and End
// go to the limits, Enter closes the sidebar. A double click goes back to the default 256px.
// While dragging, `<html class="sidebar-resizing">` stops the animations and text selection.
defineProps<{ controls: string }>()

const dragging = shallowRef(false)
let startX = 0
let startWidth = 0
let pending: number | undefined
let frame = 0

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  event.preventDefault()
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture?.(event.pointerId)
  startX = event.clientX
  startWidth = sidebarWidth.value
  dragging.value = true
  document.documentElement.classList.add('sidebar-resizing')
}

function onPointerMove(event: PointerEvent) {
  if (!dragging.value) return
  pending = startWidth + event.clientX - startX
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    if (pending !== undefined) previewSidebarWidth(pending)
  })
}

function stop() {
  if (!dragging.value) return
  cancelAnimationFrame(frame)
  frame = 0
  dragging.value = false
  document.documentElement.classList.remove('sidebar-resizing')
  setSidebarWidth(pending ?? sidebarWidth.value)
  pending = undefined
}

function onKeydown(event: KeyboardEvent) {
  const { min, max, step } = SIDEBAR_WIDTH
  const next = {
    ArrowLeft: sidebarWidth.value - step,
    ArrowRight: sidebarWidth.value + step,
    Home: min,
    End: max,
  }[event.key]
  if (next !== undefined) {
    event.preventDefault()
    setSidebarWidth(next)
  } else if (event.key === 'Enter') {
    event.preventDefault()
    toggleSidebar()
  }
}

onBeforeUnmount(stop)
</script>

<template>
  <div
    role="separator"
    tabindex="0"
    aria-orientation="vertical"
    :aria-label="t('Sidebar width')"
    :aria-controls="controls"
    :aria-valuenow="sidebarWidth"
    :aria-valuemin="SIDEBAR_WIDTH.min"
    :aria-valuemax="SIDEBAR_WIDTH.max"
    :data-dragging="dragging || undefined"
    class="absolute inset-y-0 -right-1 z-10 hidden w-2 cursor-col-resize outline-none after:absolute after:inset-y-0 after:left-[3px] after:w-0.5 after:bg-ring after:opacity-0 after:transition-opacity hover:after:opacity-100 focus-visible:after:opacity-100 data-dragging:after:opacity-100 md:block"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="stop"
    @pointercancel="stop"
    @lostpointercapture="stop"
    @dblclick="setSidebarWidth(SIDEBAR_WIDTH.default)"
    @keydown="onKeydown"
  />
</template>
