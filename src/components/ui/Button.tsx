import { clsx } from 'clsx'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size    = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:   Variant
  size?:      Size
  isLoading?: boolean
  children:   ReactNode
}

const BASE = [
  'inline-flex items-center justify-center gap-1.5',
  'font-medium rounded-xl border',
  'transition-all duration-150',
  'active:scale-95',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400',
  'disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100',
].join(' ')

type VariantStyle = { bg: string; color: string; borderColor: string; boxShadow?: string }

const VARIANTS: Record<Variant, VariantStyle> = {
  primary:   { bg: 'var(--violet)',   color: '#fff',          borderColor: 'transparent', boxShadow: '0 2px 10px var(--violet-glow)' },
  secondary: { bg: 'var(--bg-card)', color: 'var(--text-1)', borderColor: 'var(--border-default)' },
  ghost:     { bg: 'transparent',    color: 'var(--text-2)', borderColor: 'transparent' },
  danger:    { bg: '#dc2626',        color: '#fff',          borderColor: 'transparent' },
}

const SIZES: Record<Size, string> = {
  sm: 'px-2.5 py-1.5 text-xs',
  md: 'px-3.5 py-2 text-sm',
  lg: 'px-6 py-2.5 text-base',
}

export function Button({
  variant   = 'secondary',
  size      = 'md',
  isLoading = false,
  disabled,
  className,
  style,
  children,
  onMouseEnter,
  onMouseLeave,
  ...rest
}: ButtonProps) {
  const vs = VARIANTS[variant]

  return (
    <button
      disabled={disabled || isLoading}
      className={clsx(BASE, SIZES[size], className)}
      style={{
        background:  vs.bg,
        color:       vs.color,
        borderColor: vs.borderColor,
        boxShadow:   vs.boxShadow,
        fontFamily:  'var(--font-body)',
        ...style,
      }}
      onMouseEnter={(e) => {
        if (variant === 'ghost') e.currentTarget.style.color = 'var(--text-1)'
        onMouseEnter?.(e)
      }}
      onMouseLeave={(e) => {
        if (variant === 'ghost') e.currentTarget.style.color = 'var(--text-2)'
        onMouseLeave?.(e)
      }}
      {...rest}
    >
      {isLoading && (
        <span
          className="inline-block h-3.5 w-3.5 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: 'currentColor', borderTopColor: 'transparent' }}
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  )
}
