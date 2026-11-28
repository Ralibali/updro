import { useMemo, type ComponentType } from 'react'
import { Await, useLocation } from 'react-router-dom'
import loaders from 'virtual:updro-editorial-loaders'
import { appendEditorialContent, type DeepBlock } from '@/lib/editorialContent'

export type EditorialProps = { enrichment?: DeepBlock }

const requests = new Map<string, Promise<DeepBlock>>()

export function editorialPage(Page: ComponentType<EditorialProps>) {
  return function EditorialRoute() {
    const path = useLocation().pathname.replace(/\/+$/, '')
    const load = loaders[path]
    if (!load) return <Page />

    let request = requests.get(path)
    if (!request) {
      request = load().then(module => module.default).catch(error => {
        requests.delete(path)
        throw error
      })
      requests.set(path, request)
    }
    return <Await key={path} resolve={request} errorElement={<Page />}>
      {(block: DeepBlock) => <Page enrichment={block} />}
    </Await>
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
