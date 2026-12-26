import * as React from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { ToastContext, type ToastMessage, type ToastTone } from '@/components/ui/toast-context'
import { cn } from '@/lib/utils'

const TONE_STYLES: Record<ToastTone, { icon: React.ReactNode; border: string; iconWrap: string }> = {
  success: {
    icon: <CheckCircle2 className="h-4 w-4 text-primary" />,
    border: 'border-primary-border',
    iconWrap: 'bg-primary-soft',
  },
  info: {
    icon: <Info className="h-4 w-4 text-[#3b6e8c]" />,
    border: 'border-[#c8dce8]',
    iconWrap: 'bg-[#eef5f9]',
  },
  warning: {
    icon: <AlertCircle className="h-4 w-4 text-amber" />,
    border: 'border-amber-border',
    iconWrap: 'bg-amber-soft',
  },
  error: {
    icon: <AlertCircle className="h-4 w-4 text-danger" />,
    border: 'border-[#edc6c2]',
    iconWrap: 'bg-danger-soft',
  },
}

const ToastItemView: React.FC<{
  toast: ToastMessage
  onDismiss: (id: string) => void
}> = ({ toast, onDismiss }) => {
  const [paused, setPaused] = React.useState(false)
  const duration = toast.duration ?? (toast.onAction ? 4800 : 3000)

  React.useEffect(() => {
    if (paused) return
    const timer = window.setTimeout(() => onDismiss(toast.id), duration)
    return () => window.clearTimeout(timer)
  }, [duration, onDismiss, paused, toast.id])

  const tone = toast.tone ?? 'success'
  const style = TONE_STYLES[tone]

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={cn(
        'toast-item surface-popover pointer-events-auto flex w-[min(360px,calc(100vw-2rem))] items-start gap-3 rounded-xl p-3.5',
        style.border,
      )}
    >
      <span className={cn('mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', style.iconWrap)}>
        {style.icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium leading-snug text-foreground">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{toast.description}</p>
        )}
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={() => {
              toast.onAction?.()
              onDismiss(toast.id)
            }}
            className="mt-1.5 inline-flex items-center text-xs font-semibold text-primary hover:underline"
          >
            {toast.actionLabel}
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label="關閉通知"
        onClick={() => onDismiss(toast.id)}
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = React.useState<ToastMessage[]>([])

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const pushToast = React.useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }])
  }, [])

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        aria-label="系統提示訊息"
        className="pointer-events-none fixed right-4 top-4 z-[80] flex flex-col gap-2.5"
      >
        {toasts.map((toast) => (
          <ToastItemView key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}
