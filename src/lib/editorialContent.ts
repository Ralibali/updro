export interface DeepBlock {
  sections: { heading: string; content: string }[]
  faq: { q: string; a: string }[]
}

export function appendEditorialContent(target: Partial<DeepBlock>, deep: DeepBlock): void {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-zåäö0-9]/g, '')
  target.sections = target.sections ?? []
  target.faq = target.faq ?? []
  const seenH = new Set(target.sections.map(s => norm(s.heading)))
  for (const s of deep.sections) {
    if (seenH.has(norm(s.heading))) continue
    seenH.add(norm(s.heading))
    target.sections.push(s)
  }
  const seenQ = new Set(target.faq.map(f => norm(f.q)))
  for (const f of deep.faq) {
    if (seenQ.has(norm(f.q))) continue
    seenQ.add(norm(f.q))
    target.faq.push(f)
  }
}
