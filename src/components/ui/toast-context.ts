import * as React from 'react'

export type ToastTone = 'success' | 'info' | 'warning' | 'error'

export interface ToastMessage {
  id: string
  title: string
  description?: string
  tone?: ToastTone
  actionLabel?: string
  onAction?: () => void
  duration?: number
}

export interface ToastContextValue {
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void
}

export const ToastContext = React.createContext<ToastContextValue | null>(null)

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return ctx
}
