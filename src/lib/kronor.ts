// Users can type whole kronor or paste Swedish amounts with a thousands separator.
export function kronor(value: string) {
  const amount = value.trim()
  if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)$/.test(amount)) return null
  const parsed = Number(amount.replace(/\s/g, ''))
  return Number.isSafeInteger(parsed) && parsed <= 999_999_999_999 ? parsed : null
}
