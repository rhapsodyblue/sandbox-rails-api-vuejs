import { readonly, shallowRef } from 'vue'

// The sidebar from 768px up: closed or open (Todoist's toggle) and its width, dragged on its edge
// like Claude Code's sidebar. Saved in localStorage like the theme (lib/theme.ts) and applied to
// `<html>`: the `sidebar-collapsed` class and the `--sidebar-width` variable, which the layout's
// classes read. index.html applies the saved state before the first paint with the same rules:
// keep them in step. Below 768px the sidebar is a top bar and neither applies.

export const SIDEBAR_STORAGE_KEY = 'sidebar'
export const SIDEBAR_WIDTH_STORAGE_KEY = 'sidebar-width'

/** Pixels: the design system's 256px, between 200 and 400; the keyboard moves it by 16. */
export const SIDEBAR_WIDTH = { min: 200, max: 400, default: 256, step: 16 } as const

/** A width within the limits, in whole pixels; the default for anything that is not a number. */
export function clampSidebarWidth(width: number): number {
  if (!Number.isFinite(width)) return SIDEBAR_WIDTH.default
  return Math.round(Math.min(SIDEBAR_WIDTH.max, Math.max(SIDEBAR_WIDTH.min, width)))
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // Storage is unavailable (private browsing, blocked): the state lasts for this page only.
  }
}

/** Whether the saved state is closed (open when nothing valid is saved). */
export function readSidebarCollapsed(): boolean {
  return read(SIDEBAR_STORAGE_KEY) === 'collapsed'
}

/** The saved width; the default when none is saved, or it is not a number within the limits. */
export function readSidebarWidth(): number {
  const value = Number(read(SIDEBAR_WIDTH_STORAGE_KEY) ?? Number.NaN)
  return value >= SIDEBAR_WIDTH.min && value <= SIDEBAR_WIDTH.max
    ? Math.round(value)
    : SIDEBAR_WIDTH.default
}

const collapsed = shallowRef(false)
const width = shallowRef<number>(SIDEBAR_WIDTH.default)

/** Whether the sidebar is closed. */
export const sidebarCollapsed = readonly(collapsed)
/** The sidebar's width in pixels. */
export const sidebarWidth = readonly(width)

function apply(): void {
  const root = document.documentElement
  root.classList.toggle('sidebar-collapsed', collapsed.value)
  root.style.setProperty('--sidebar-width', `${width.value}px`)
}

/** Closes or opens the sidebar and saves it. */
export function setSidebarCollapsed(value: boolean): void {
  collapsed.value = value
  write(SIDEBAR_STORAGE_KEY, value ? 'collapsed' : null)
  apply()
}

export function toggleSidebar(): void {
  setSidebarCollapsed(!collapsed.value)
}

/** Shows a width without saving it (while dragging). */
export function previewSidebarWidth(value: number): void {
  width.value = clampSidebarWidth(value)
  apply()
}

/** Sets the width (within the limits) and saves it. */
export function setSidebarWidth(value: number): void {
  previewSidebarWidth(value)
  write(
    SIDEBAR_WIDTH_STORAGE_KEY,
    width.value === SIDEBAR_WIDTH.default ? null : String(width.value),
  )
}

/** "⌘B" on Apple devices, "Ctrl+B" elsewhere: for the toggle buttons' tooltips. */
export function sidebarShortcutLabel(): string {
  return /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘B' : 'Ctrl+B'
}

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

/** Ctrl+B (⌘B on a Mac) toggles the sidebar, like shadcn/ui's, except while typing or in a dialog. */
function onKeydown(event: KeyboardEvent): void {
  if (event.key.toLowerCase() !== 'b' || !(event.ctrlKey || event.metaKey)) return
  if (event.altKey || event.shiftKey || event.repeat) return
  if (isTyping(event.target) || document.querySelector('dialog[open]')) return
  event.preventDefault()
  toggleSidebar()
}

/**
 * Applies the saved state, toggles on Ctrl+B / ⌘B, and follows changes made in other tabs. Returns
 * a function that stops listening (for tests).
 */
export function initSidebar(): () => void {
  collapsed.value = readSidebarCollapsed()
  width.value = readSidebarWidth()
  apply()

  const onStorage = (event: StorageEvent) => {
    if (
      event.key !== null &&
      event.key !== SIDEBAR_STORAGE_KEY &&
      event.key !== SIDEBAR_WIDTH_STORAGE_KEY
    )
      return
    collapsed.value = readSidebarCollapsed()
    width.value = readSidebarWidth()
    apply()
  }
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('storage', onStorage)
  }
}
