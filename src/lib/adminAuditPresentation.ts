type AuditDetail = { label: string; value: string }

const actionLabels: Record<string, string> = {
  create_user: 'Användare skapad',
  update_user: 'Användare uppdaterad',
  delete_user: 'Användare raderad',
  update_supplier: 'Byrå uppdaterad',
  verify_supplier: 'Byrå verifierad',
  delete_project: 'Uppdrag raderat',
  approve_project: 'Uppdrag godkänt',
  reject_project: 'Uppdrag avvisat',
  verify_project_lead: 'Uppdrag granskat',
  review_lead_refund: 'Kreditprövning granskad',
  report_project_outcome: 'Uppdragets utfall uppdaterat',
}

const targetLabels: Record<string, string> = {
  user: 'Användare', profiles: 'Användare',
  supplier: 'Byrå', supplier_profiles: 'Byrå',
  project: 'Uppdrag', projects: 'Uppdrag',
  guest_lead: 'Gästförfrågan', guest_leads: 'Gästförfrågan',
  lead_refund_request: 'Kreditprövning', offer: 'Offert', offers: 'Offert',
}

const statusLabels: Record<string, string> = {
  pending: 'Väntar på granskning', active: 'Öppet', rejected: 'Avvisat',
  closed: 'Stängt', completed: 'Slutfört', draft: 'Utkast',
}

const booleanLabels: Record<string, string> = {
  email_verified: 'E-post verifierad',
  phone_verified: 'Telefon verifierad',
  budget_verified: 'Budget kontrollerad',
  brief_verified: 'Brief kontrollerad',
  activated: 'Uppdrag aktiverat',
  credit_refunded: 'Kredit återförd',
  has_offer: 'Offert kopplad',
  has_value: 'Uppdragsvärde angivet',
  orphaned_guest_lead: 'Gästförfrågan finns kvar',
}

const lookup = (labels: Record<string, string>, value: unknown) =>
  typeof value === 'string' && Object.hasOwn(labels, value) ? labels[value] : undefined

export const auditActionLabel = (action: string) => lookup(actionLabels, action) || 'Administrativ händelse'
export const auditTargetLabel = (target: string) => lookup(targetLabels, target) || 'Övrigt'

/** Only known booleans, bounded numbers and enums reach the overview. Never print free text or nested payloads. */
export function auditDetails(details: unknown): AuditDetail[] {
  if (!details || typeof details !== 'object' || Array.isArray(details)) return []
  const record = details as Record<string, unknown>
  const rows: AuditDetail[] = []
  const enums: Array<[string, string, Record<string, string>]> = [
    ['status', 'Status', statusLabels],
    ['decision', 'Beslut', { approved: 'Godkänt', rejected: 'Avslaget' }],
    ['outcome', 'Utfall', { hired: 'Byrå anlitad', still_deciding: 'Beslut återstår', not_proceeding: 'Går inte vidare' }],
  ]
  for (const [field, label, values] of enums) {
    const value = lookup(values, record[field])
    if (value) rows.push({ label, value })
  }
  if (typeof record["lead_score"] === 'number' && Number.isFinite(record["lead_score"]) && record["lead_score"] >= 0 && record["lead_score"] <= 100) {
    rows.push({ label: 'Kvalitetspoäng', value: String(record["lead_score"]) })
  }
  for (const [field, label] of Object.entries(booleanLabels)) {
    if (typeof record[field] === 'boolean') rows.push({ label, value: record[field] ? 'Ja' : 'Nej' })
  }
  return rows
}
