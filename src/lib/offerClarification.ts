const questions = {
  price: 'Vad uppskattar ni att uppdraget kostar totalt, och vilka kostnader kan tillkomma?',
  scope: 'Vilka leveranser ingår i offerten och vad behöver vi själva stå för?',
  timeline: 'När kan ni starta och när räknar ni med att kunna leverera?',
}

export type OfferClarificationTopic = keyof typeof questions

export function offerClarificationState(projectId: string, supplierId: string, topic: OfferClarificationTopic) {
  return { offerClarification: { projectId, supplierId, topic } }
}

export function readOfferQuestion(state: unknown, projectId: string, supplierId: string): string | undefined {
  if (!state || typeof state !== 'object' || !('offerClarification' in state)) return
  const request = state.offerClarification
  if (!request || typeof request !== 'object') return
  if (!('projectId' in request) || request.projectId !== projectId) return
  if (!('supplierId' in request) || request.supplierId !== supplierId) return
  if (!('topic' in request) || typeof request.topic !== 'string' || !Object.hasOwn(questions, request.topic)) return
  return questions[request.topic as OfferClarificationTopic]
}
