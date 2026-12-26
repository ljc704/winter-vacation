import * as React from 'react'
import { cn } from '@/lib/utils'

interface CustomCheckboxProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  id?: string
  ariaLabel?: string
  size?: 'md' | 'lg'
  disabled?: boolean
  className?: string
}

export const CustomCheckbox: React.FC<CustomCheckboxProps> = ({
  checked,
  onCheckedChange,
  id,
  ariaLabel,
  size = 'lg',
  disabled = false,
  className,
}) => {
  const [animKey, setAnimKey] = React.useState(0)

  const handleToggle = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation()
    if (disabled) return
    const next = !checked
    if (next) {
      setAnimKey((k) => k + 1)
    }
    onCheckedChange(next)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      handleToggle(e)
    }
  }

  const boxClass = size === 'lg' ? 'h-6 w-6 rounded-[7px]' : 'h-5 w-5 rounded-[6px]'
  const svgSize = size === 'lg' ? 14 : 12

  return (
    <button
      id={id}
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-disabled={disabled}
      disabled={disabled}
      onClick={handleToggle}
      onKeyDown={handleKeyDown}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center border-[1.75px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-1',
        boxClass,
        checked
          ? 'border-primary bg-primary text-primary-foreground shadow-[0_2px_8px_-2px_rgba(47,111,94,0.45)]'
          : 'border-[#c5cec1] bg-card hover:border-primary/70 hover:bg-primary-soft/50',
        checked && animKey > 0 && 'checkbox-pop',
        disabled && 'cursor-not-allowed opacity-45',
        className,
      )}
    >
      <svg
        key={animKey}
        width={svgSize}
        height={svgSize}
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className="overflow-visible"
      >
        {checked && (
          <path
            d="M3 8.5L6.4 11.8L13.2 4.6"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="checkbox-path"
          />
        )}
      </svg>
    </button>
  )
}
