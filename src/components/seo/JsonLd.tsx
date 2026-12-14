import { useEffect } from 'react'
import { setJsonLd } from '@/lib/seoHelpers'

/** Replaces matching prerendered nodes and removes route data on unmount. */
export default function JsonLd({ id, data }: { id: string; data: object }) {
  useEffect(() => {
    const script = setJsonLd(id, data)
    return () => script?.remove()
  }, [id, data])
  return null
}
