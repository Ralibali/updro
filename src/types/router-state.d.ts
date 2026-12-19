import '@tanstack/history'

/** Router history state written by this app's `<Link state>` / `navigate(..., { state })` call sites. */
declare module '@tanstack/history' {
  interface HistoryState {
    projectBrief?: string | undefined
    receipt?: { projectId: string; emailSent: boolean; entryKey: string } | undefined
    offerClarification?: { projectId: string; supplierId: string; topic: 'price' | 'scope' | 'timeline' } | undefined
  }
}
