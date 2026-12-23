import { Component, use, useMemo, type ComponentType, type ReactNode } from 'react'
import { useLocation } from '@/lib/router-compat'
import loaders from 'virtual:updro-editorial-loaders'
import { appendEditorialContent, type DeepBlock } from '@/lib/editorialContent'

export type EditorialProps = { enrichment?: DeepBlock }

const requests = new Map<string, Promise<DeepBlock>>()

/** Shows the page without its extra content when that content fails to load. */
class WithoutEnrichment extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/** Suspends until the content has loaded (replaces React Router's Await). */
function Enriched<P extends object>({ request, Page, page }: { request: Promise<DeepBlock>; Page: ComponentType<EditorialProps & P>; page: P }) {
  return <Page {...page} enrichment={use(request)} />
}

export function editorialPage<P extends object = object>(Page: ComponentType<EditorialProps & P>) {
  return function EditorialRoute(page: P) {
    const path = useLocation().pathname.replace(/\/+$/, '')
    const load = loaders[path]
    if (!load) return <Page {...page} />

    let request = requests.get(path)
    if (!request) {
      request = load().then(module => module.default).catch(error => {
        requests.delete(path)
        throw error
      })
      requests.set(path, request)
    }
    return <WithoutEnrichment key={path} fallback={<Page {...page} />}>
      <Enriched request={request} Page={Page} page={page} />
    </WithoutEnrichment>
  }
}

export function useEditorialContent<T extends Partial<DeepBlock> | undefined | null>(source: T, block?: DeepBlock): T {
  return useMemo(() => {
    if (!source || !block) return source
    const page = { ...source, sections: [...(source.sections ?? [])], faq: [...(source.faq ?? [])] }
    appendEditorialContent(page, block)
    return page
  }, [source, block])
}
