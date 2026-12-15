// Tailwind class sets for the UI primitives, copied from sandbox-kmp-ktor-swift-remix
// (`web/app/ui/classes.ts`), which follows the design system's Button, Input, and Card. There is no tailwind-merge, so
// callers add only classes that don't conflict with these (pick a variant or size instead).
// Tailwind scans this file, so every class appears here as a full literal.

const BUTTON_BASE =
  'inline-flex shrink-0 cursor-pointer items-center rounded-lg border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0'

const FIELD =
  'w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-sm font-normal text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20'

const CARD =
  'flex flex-col overflow-hidden rounded-xl bg-card text-sm text-card-foreground shadow-(--ring-card)'

const BUTTON_VARIANTS = {
  /**
   * The design system's gradient: blue-700 to blue-500 at 60%, white text in both modes. 105deg is close to the iOS
   * gradient's corner-to-corner axis on a wide button; `to-br` would run nearly top to bottom.
   */
  default:
    'bg-linear-105/srgb from-primary-gradient-start to-primary-gradient-end to-60% text-primary-gradient-foreground hover:to-primary-gradient-end-hover active:to-primary-gradient-end-hover',
  outline: 'border-border bg-background hover:bg-muted hover:text-foreground',
  ghost: 'hover:bg-muted hover:text-foreground',
  /** A filled neutral button (the confirm dialog's Cancel): the text color at 10%, in both modes. */
  secondary: 'bg-foreground/10 font-semibold text-foreground hover:bg-foreground/15',
  /** The solid red of a final confirmation (the confirm dialog's Delete), white text. */
  destructiveSolid:
    'bg-destructive-solid font-semibold text-destructive-solid-foreground hover:bg-destructive-solid-hover focus-visible:border-destructive-solid focus-visible:ring-destructive-solid/40',
  destructive:
    'bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20',
}

const BUTTON_SIZES = {
  /** 28px. */
  sm: 'h-7 justify-center gap-1 rounded-md px-2.5 text-[0.8rem] [&_svg]:size-3.5',
  default: 'h-8 justify-center gap-1.5 px-2.5 text-sm',
  /** 36px (form buttons, the error pages' buttons). */
  lg: 'h-9 justify-center gap-1.5 px-2.5 text-sm',
  icon: 'size-8 justify-center',
  /** Full width, left aligned (the sidebar's Sign out). */
  block: 'h-8 w-full justify-start gap-1.5 px-2.5 text-sm',
}

export type ButtonVariant = keyof typeof BUTTON_VARIANTS
export type ButtonSize = keyof typeof BUTTON_SIZES

export function button(variant: ButtonVariant = 'default', size: ButtonSize = 'default'): string {
  return join(BUTTON_BASE, BUTTON_VARIANTS[variant], BUTTON_SIZES[size])
}

export function field(extra = ''): string {
  return join(FIELD, extra)
}

export function card(extra = ''): string {
  return join(CARD, extra)
}

function join(...classes: string[]): string {
  return classes.filter((value) => value !== '').join(' ')
}
