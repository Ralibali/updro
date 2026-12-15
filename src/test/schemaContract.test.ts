// @vitest-environment node
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { inspectSchemaContract } from '../../scripts/verify-schema-contract.mjs'

// The existing mandatory contract is kept independent of the checker's lists.
const tables = ['project_agreements', 'project_agreement_events', 'project_attribution', 'project_outcomes', 'lead_refund_requests', 'notification_email_queue']
const rpcs = ['submit_project_offer', 'unlock_project_for_supplier', 'decide_project_offer', 'close_project_without_offer', 'get_unlocked_project_contact', 'get_buyer_project_offers', 'get_project_agreement', 'update_project_agreement', 'get_public_agencies', 'save_project_attribution', 'report_project_outcome', 'request_lead_refund', 'review_lead_refund_request', 'get_project_slot_summary', 'get_my_conversations', 'get_chat_party', 'admin_edge_function_summary']
const revisionRpcs = ['decide_project_offer_version', 'get_offer_revisions', 'revise_project_offer']

function fixture(revisions = false) {
  return `export type Database = {
  public: {
    Tables: {
      offers: {
        Row: {
          id: string
${revisions ? '          revision: number\n' : ''}        }
      }
${[...tables, ...(revisions ? ['offer_revisions'] : [])].map(name => `      ${name}: { Row: { id: string } }`).join('\n')}
    }
    Functions: {
${[...rpcs, ...(revisions ? revisionRpcs : [])].map(name => `      ${name}: { Args: never; Returns: string }`).join('\n')}
    }
  }
}
`
}

describe('schema contract rollout boundary', () => {
  it('allows the supported base flow but explicitly leaves absent revisions pending', () => {
    expect(inspectSchemaContract(fixture())).toEqual({ failures: [], offerRevisions: 'pending' })
    const strict = inspectSchemaContract(fixture(), { requireOfferRevisions: true })
    expect(strict.failures.join(' ')).toContain('offers.revision')
    for (const name of ['offer_revisions', ...revisionRpcs]) expect(strict.failures.join(' ')).toContain(name)
  })

  it('still blocks every original base-table and base-RPC requirement', () => {
    for (const name of [...tables, ...rpcs]) {
      const missing = fixture().replace(`      ${name}:`, `      removed_${name}:`)
      expect(inspectSchemaContract(missing).failures.join(' ')).toContain(name)
    }
  })

  it('blocks partial revision contracts even without strict mode', () => {
    for (const name of ['offer_revisions', ...revisionRpcs]) {
      const missing = fixture(true).replace(`      ${name}:`, `      removed_${name}:`)
      expect(inspectSchemaContract(missing).offerRevisions).toBe('incomplete')
      expect(inspectSchemaContract(missing).failures.join(' ')).toContain(name)
    }
    expect(inspectSchemaContract(fixture(true).replace('          revision: number\n', '')).failures.join(' ')).toContain('offers.revision')
  })

  it('accepts a complete revision contract in strict mode and rejects unreadable snapshots', () => {
    expect(inspectSchemaContract(fixture(true), { requireOfferRevisions: true })).toEqual({ failures: [], offerRevisions: 'ready' })
    expect(inspectSchemaContract('invalid').failures).not.toEqual([])
  })

  it('reports the pending feature in the CLI and keeps the activation command blocking', () => {
    const directory = mkdtempSync(join(tmpdir(), 'updro-schema-contract-'))
    try {
      const schemaDirectory = join(directory, 'src/integrations/supabase')
      mkdirSync(schemaDirectory, { recursive: true })
      writeFileSync(join(schemaDirectory, 'types.ts'), fixture())
      const script = resolve('scripts/verify-schema-contract.mjs')
      const base = spawnSync(process.execPath, [script], { cwd: directory, encoding: 'utf8' })
      expect(base.status).toBe(0)
      expect(base.stderr).toContain('PENDING')
      expect(base.stdout).toContain('Base contract OK')
      const strict = spawnSync(process.execPath, [script, '--require-offer-revisions'], { cwd: directory, encoding: 'utf8' })
      expect(strict.status).toBe(1)
      expect(strict.stderr).toContain('Offer revisions are not ready')
      const typo = spawnSync(process.execPath, [script, '--require-offer-revision'], { cwd: directory, encoding: 'utf8' })
      expect(typo.status).toBe(1)
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  })
})
