#!/usr/bin/env node
// Check the generated target-schema snapshot, never pretend a pending migration exists.
// The client supports the pre-revision database: editing is hidden without an
// offers.revision value and only version-1 decisions can use the original RPC.
// Full revision rollout MUST pass --require-offer-revisions after deployment.

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const TYPES_PATH = resolve(process.cwd(), 'src/integrations/supabase/types.ts')

const REQUIRED_TABLES = [
  'project_agreements',
  'project_agreement_events',
  'project_attribution',
  'project_outcomes',
  'lead_refund_requests',
  'notification_email_queue',
]

const REQUIRED_RPCS = [
  'submit_project_offer',
  'unlock_project_for_supplier',
  'decide_project_offer',
  'close_project_without_offer',
  'get_unlocked_project_contact',
  'get_buyer_project_offers',
  'get_project_agreement',
  'update_project_agreement',
  'get_public_agencies',
  'save_project_attribution',
  'report_project_outcome',
  'request_lead_refund',
  'review_lead_refund_request',
  'get_project_slot_summary',
  'get_my_conversations',
  'get_chat_party',
  'admin_edge_function_summary',
]

const REVISION_RPCS = ['decide_project_offer_version', 'get_offer_revisions', 'revise_project_offer']
const hasEntry = (block, name) => new RegExp(`^\\s{6}${name}:\\s*{`, 'm').test(block)

export function inspectSchemaContract(source, { requireOfferRevisions = false } = {}) {
  const tablesBlock = source.match(/Tables:\s*{([\s\S]*?)\n\s{4}}\n/)?.[1]
  const functionsBlock = source.match(/Functions:\s*{([\s\S]*?)\n\s{4}}\n/)?.[1]
  if (!tablesBlock || !functionsBlock) {
    return { failures: ['Could not locate the Tables/Functions blocks in generated types.'], offerRevisions: 'unknown' }
  }

  const failures = []
  const missingTables = REQUIRED_TABLES.filter(name => !hasEntry(tablesBlock, name))
  const missingRpcs = REQUIRED_RPCS.filter(name => !hasEntry(functionsBlock, name))
  if (missingTables.length) failures.push(`Missing tables in generated types: ${missingTables.join(', ')}`)
  if (missingRpcs.length) failures.push(`Missing RPCs in generated types: ${missingRpcs.join(', ')}`)

  const offers = tablesBlock.match(/^\s{6}offers:\s*{([\s\S]*?)^\s{6}}/m)?.[1] || ''
  const offersRow = offers.match(/^\s{8}Row:\s*{([\s\S]*?)^\s{8}}/m)?.[1] || ''
  const revisionObjects = [
    ['offer_revisions', hasEntry(tablesBlock, 'offer_revisions')],
    ['offers.revision', /^\s{10}revision:\s*number\b/m.test(offersRow)],
    ...REVISION_RPCS.map(name => [name, hasEntry(functionsBlock, name)]),
  ]
  const missingRevisionObjects = revisionObjects.filter(([, present]) => !present).map(([name]) => name)
  const offerRevisions = missingRevisionObjects.length === 0 ? 'ready'
    : missingRevisionObjects.length === revisionObjects.length ? 'pending' : 'incomplete'
  if (offerRevisions === 'incomplete' || (requireOfferRevisions && offerRevisions !== 'ready')) {
    failures.push(`Offer revisions are not ready; missing: ${missingRevisionObjects.join(', ')}`)
  }
  return { failures, offerRevisions }
}

function main(args) {
  if (args.some(arg => arg !== '--require-offer-revisions')) {
    console.error('Usage: node scripts/verify-schema-contract.mjs [--require-offer-revisions]')
    return 1
  }
  let source
  try {
    source = readFileSync(TYPES_PATH, 'utf8')
  } catch (error) {
    console.error(`[schema-contract] Could not read ${TYPES_PATH}: ${error.message}`)
    return 1
  }
  const result = inspectSchemaContract(source, { requireOfferRevisions: args.includes('--require-offer-revisions') })
  if (result.offerRevisions === 'pending') {
    console.warn('[schema-contract] PENDING — offer revisions are absent from this generated schema snapshot. Revision editing is unavailable; the existing version-1 decision flow remains supported.')
    console.warn('[schema-contract] Full rollout requires migration 20261206170000_offer_revisions.sql, types regenerated from the target database, and --require-offer-revisions. This check does not apply or verify a live migration.')
  }
  if (result.failures.length) {
    console.error('[schema-contract] Contract check failed:')
    for (const message of result.failures) console.error(`  - ${message}`)
    console.error('Verify the target database and regenerate its types. Do not add undeployed objects to the generated file.')
    return 1
  }
  console.log(`[schema-contract] Base contract OK — ${REQUIRED_TABLES.length} tables and ${REQUIRED_RPCS.length} RPCs present in the generated snapshot.`)
  if (result.offerRevisions === 'ready') console.log('[schema-contract] Offer-revision contract present in the generated snapshot; live deployment and permissions require separate verification.')
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2))
}
