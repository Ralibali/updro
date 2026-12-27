import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({ supplierProfile: null as null | { referral_code: string | null } }))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => auth }))

import ClientTipCard from './ClientTipCard'

beforeEach(() => { auth.supplierProfile = { referral_code: 'a1b2c3d4' } })

it('copies a ready reply that holds the agency link and states the reward', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.assign(navigator, { clipboard: { writeText } })
  render(<ClientTipCard />)
  fireEvent.click(screen.getByRole('button', { name: 'Kopiera färdigt svar' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Kopierat' })).toBeInTheDocument())
  expect(writeText.mock.calls[0]![0]).toContain('https://updro.se/publicera?tips=a1b2c3d4')
  expect(writeText.mock.calls[0]![0]).toContain('gratis lead')
})

it('stays hidden for an agency without a code', () => {
  auth.supplierProfile = { referral_code: null }
  const { container } = render(<ClientTipCard />)
  expect(container).toBeEmptyDOMElement()
})
