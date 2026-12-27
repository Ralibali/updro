import { normalizeReferralCode } from './campaign'
import type { Touch } from './attribution'

/** `source` on the saved touch when an agency passed its client on to Updro. */
export const CLIENT_TIP_SOURCE = 'byratips'

/** Agency codes are eight lower-case letters or digits (see supplier_profiles.referral_code). */
export const parseClientTipCode = (raw: string | null | undefined): string => {
  const code = normalizeReferralCode(raw)
  return code.length === 8 ? code : ''
}

export const buildClientTipLink = (code: string, origin = 'https://updro.se'): string =>
  `${origin.replace(/\/$/, '')}/publicera?tips=${encodeURIComponent(code)}`

/**
 * The code comes from the address the buyer has open, and the form says that it is saved.
 * Nothing is read from or written to the device, so this does not depend on cookie consent.
 */
export const clientTipTouch = (code: string, now = new Date()): Touch | null => code ? {
  source: CLIENT_TIP_SOURCE,
  medium: 'referral',
  campaign: code,
  term: null,
  content: null,
  landing_path: '/publicera',
  referrer: null,
  timestamp: now.toISOString(),
} : null
