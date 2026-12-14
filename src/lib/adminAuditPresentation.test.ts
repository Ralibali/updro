import { describe, expect, it } from 'vitest'
import { auditActionLabel, auditDetails, auditTargetLabel } from './adminAuditPresentation'

describe('audit overview privacy', () => {
  it('keeps decisions useful while excluding contacts, free text, identifiers and nested snapshots', () => {
    const details = {
      status: 'rejected', credit_refunded: true, lead_score: 80,
      email: 'private@example.test', phone: '+46701234567', buyer_id: 'private-user-id',
      title: 'Private project title', note: 'Private explanation',
      guest_lead: { email: 'guest@example.test', full_name: 'Private person' },
    }
    const before = JSON.stringify(details)
    expect(auditDetails(details)).toEqual([
      { label: 'Status', value: 'Avvisat' },
      { label: 'Kvalitetspoäng', value: '80' },
      { label: 'Kredit återförd', value: 'Ja' },
    ])
    expect(JSON.stringify(details)).toBe(before)
  })

  it('does not trust unknown enum values or payloads under an otherwise allowed key', () => {
    expect(auditDetails({ status: 'person@example.test', decision: '__proto__', outcome: 'toString', email_verified: { email: 'secret' }, lead_score: 'private' })).toEqual([])
    for (const value of [null, 'secret', [{ email: 'secret' }]]) expect(auditDetails(value)).toEqual([])
    expect(auditActionLabel('private@example.test')).toBe('Administrativ händelse')
    expect(auditTargetLabel('__proto__')).toBe('Övrigt')
    expect(auditActionLabel('delete_project')).toBe('Uppdrag raderat')
  })
})
