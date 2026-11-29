import { useEffect } from 'react'

/** Slot ownership can change while a tab is open, including at the agency's own deadline. */
export function useOfferSlotRefresh(deadline: number, refresh: () => void) {
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') refresh() }
    document.addEventListener('visibilitychange', onVisible)
    const delay = deadline - Date.now()
    const timer = Number.isFinite(delay) && delay > 0 ? window.setTimeout(refresh, delay + 50) : undefined
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.clearTimeout(timer)
    }
  }, [deadline, refresh])
}
