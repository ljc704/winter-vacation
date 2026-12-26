import * as React from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
  prompt: () => Promise<void>
}

export interface PwaStatus {
  canInstall: boolean
  isInstalled: boolean
  isOnline: boolean
  needRefresh: boolean
  installApp: () => Promise<'accepted' | 'dismissed' | 'unavailable'>
  applyUpdate: () => Promise<void>
}

export function usePwa(callbacks?: {
  onOfflineReady?: () => void
  onNeedRefresh?: (applyUpdate: () => Promise<void>) => void
}): PwaStatus {
  const [deferredPrompt, setDeferredPrompt] = React.useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = React.useState(() => {
    if (typeof window === 'undefined') return false
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    )
  })
  const [isOnline, setIsOnline] = React.useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )

  const callbacksRef = React.useRef(callbacks)
  React.useEffect(() => {
    callbacksRef.current = callbacks
  })

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onOfflineReady() {
      callbacksRef.current?.onOfflineReady?.()
    },
    onNeedRefresh() {
      callbacksRef.current?.onNeedRefresh?.(() => updateServiceWorker(true))
    },
  })

  React.useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const handleAppInstalled = () => {
      setIsInstalled(true)
      setDeferredPrompt(null)
    }

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('appinstalled', handleAppInstalled)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleAppInstalled)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const installApp = React.useCallback(async () => {
    if (!deferredPrompt) return 'unavailable'
    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setDeferredPrompt(null)
      setIsInstalled(true)
    }
    return outcome
  }, [deferredPrompt])

  const applyUpdate = React.useCallback(async () => {
    await updateServiceWorker(true)
  }, [updateServiceWorker])

  return {
    canInstall: Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    isOnline,
    needRefresh,
    installApp,
    applyUpdate,
  }
}
