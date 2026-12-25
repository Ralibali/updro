import { Suspense } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from '@/test/router'
import { beforeEach, expect, it, vi } from 'vitest'
import { trackClick } from '@/hooks/usePageTracking'
import { trackLeadStarted } from '@/lib/analytics'
import SubPage from './SubPage'

// Optional long-form articles are checked in the delivered-pages build.
// Exercise the core page and its real router without waiting for a lazy article import.
vi.mock('virtual:updro-editorial-loaders', () => ({ default: {} }))
vi.mock('@/components/Navbar', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
vi.mock('@/hooks/usePageTracking', () => ({ trackClick: vi.fn() }))
vi.mock('@/lib/analytics', () => ({ trackLeadStarted: vi.fn() }))

function Destination() {
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  return <>
    <p data-url={pathname + search}>{(state as { projectBrief?: string } | null)?.projectBrief}</p>
    <button onClick={() => navigate(-1)}>Bakåt</button>
    <button onClick={() => navigate('/ai-utveckling/foretag')}>Öppna guiden igen</button>
  </>
}

function visit(path = '/ai-utveckling/foretag') {
  return render(
    <MemoryRouter initialEntries={[{ pathname: path, key: 'guide-entry' }]}>
      <Routes>
        <Route path="/:category/:sub" element={<Suspense><SubPage /></Suspense>} />
        <Route path="/publicera" element={<Destination />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => { vi.clearAllMocks() })

it('visar sex konkreta prov och jämförelsestöd utan att välja leverantör', async () => {
  visit()
  const select = await screen.findByLabelText('Välj ett branschexempel', {}, { timeout: 5000 })
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('AI för svenska företag')
  expect(screen.getByRole('link', { name: 'Jämför byråofferter' })).toHaveAttribute('href', '/verktyg/jamfor-byraofferter')
  expect(screen.getByRole('link', { name: 'Prisguide för AI-utveckling' })).toHaveAttribute('href', '/priser/ai-utveckling')
  expect(document.body.innerHTML).not.toMatch(/aurora media|auroramedia\.se|\/byra\//i)
  const field = screen.getByRole('textbox', { name: 'Beskriv ditt projekt' })
  expect(field).toHaveValue('')
  for (const [value, text] of Object.entries({
    ehandel: 'produkttexter', bygg: 'offertuppföljning', fastighet: 'felanmälningar',
    industri: 'reservdelsnummer', transport: 'leveransrapporter', hotell: 'gästfrågor',
  })) {
    fireEvent.change(select, { target: { value } })
    expect((field as HTMLTextAreaElement).value).toContain(text)
  }
  expect(trackClick).not.toHaveBeenCalled()
  expect(trackLeadStarted).not.toHaveBeenCalled()
})

it('behåller egna ändringar vid branschbyte och skickar bara kategorin i adressen', async () => {
  visit()
  const select = await screen.findByLabelText('Välj ett branschexempel', {}, { timeout: 5000 })
  const field = screen.getByRole('textbox', { name: 'Beskriv ditt projekt' })
  const draft = 'Granska produkttexter för tio fiktiva stolar.'
  fireEvent.change(select, { target: { value: 'ehandel' } })
  fireEvent.change(field, { target: { value: draft } })
  fireEvent.change(select, { target: { value: 'bygg' } })
  expect(field).not.toHaveValue(draft)
  fireEvent.change(select, { target: { value: 'ehandel' } })
  expect(field).toHaveValue(draft)
  fireEvent.click(screen.getByRole('button', { name: 'Fortsätt till uppdraget' }))
  expect(await screen.findByText(draft)).toHaveAttribute('data-url', '/publicera?kategori=AI-utveckling')
  expect(trackLeadStarted).toHaveBeenCalledWith('sub_hero:ai-utveckling/foretag')
  expect(trackClick).toHaveBeenCalledTimes(1)
  expect(JSON.stringify(vi.mocked(trackClick).mock.calls)).not.toContain(draft)
})

it('återställer hotellval, redigeringar och fri text vid Bakåt från uppdraget', async () => {
  visit()
  const select = await screen.findByLabelText('Välj ett branschexempel')
  const field = () => screen.getByRole('textbox', { name: 'Beskriv ditt projekt' })
  const drafts = { '': 'Eget projekt', bygg: 'Följ upp tre offerter', hotell: 'Granska svar om våra bokningsvillkor' }
  for (const [value, text] of Object.entries(drafts)) {
    fireEvent.change(select, { target: { value } })
    fireEvent.change(field(), { target: { value: text } })
  }
  fireEvent.click(screen.getByRole('button', { name: 'Fortsätt till uppdraget' }))
  expect(await screen.findByText(drafts.hotell)).toHaveAttribute('data-url', '/publicera?kategori=AI-utveckling')
  fireEvent.click(screen.getByRole('button', { name: 'Bakåt' }))
  const restored = await screen.findByLabelText('Välj ett branschexempel')
  expect(restored).toHaveValue('hotell')
  expect(field()).toHaveValue(drafts.hotell)
  fireEvent.change(restored, { target: { value: 'bygg' } })
  expect(field()).toHaveValue(drafts.bygg)
  fireEvent.change(restored, { target: { value: '' } })
  expect(field()).toHaveValue(drafts[''])
  expect(trackClick).toHaveBeenCalledTimes(1)
})

it('flyttar fokus till underlaget och behåller texten genom Fortsätt och Bakåt', async () => {
  visit()
  const select = await screen.findByLabelText('Välj ett branschexempel')
  const draft = 'Granska hotellets svar om sen incheckning.'
  fireEvent.change(select, { target: { value: 'hotell' } })
  fireEvent.change(screen.getByRole('textbox'), { target: { value: draft } })
  select.scrollIntoView = vi.fn()
  const shortcut = screen.getByText('Tillbaka till ert underlag')
  shortcut.focus()
  fireEvent.click(shortcut)
  expect(select).toHaveFocus()
  expect(select.scrollIntoView).toHaveBeenCalledWith({ block: 'center' })
  expect(shortcut).toHaveAttribute('type', 'button')
  expect(select).toHaveValue('hotell')
  expect(screen.getByRole('textbox')).toHaveValue(draft)
  fireEvent.click(screen.getByRole('button', { name: 'Fortsätt till uppdraget' }))
  expect(await screen.findByText(draft)).toHaveAttribute('data-url', '/publicera?kategori=AI-utveckling')
  fireEvent.click(screen.getByRole('button', { name: 'Bakåt' }))
  expect(await screen.findByLabelText('Välj ett branschexempel')).toHaveValue('hotell')
  expect(screen.getByRole('textbox')).toHaveValue(draft)
})

it('börjar tomt på en ny historikpost och i en annan router med samma nyckel', async () => {
  const first = visit()
  fireEvent.change(await screen.findByLabelText('Välj ett branschexempel'), { target: { value: 'hotell' } })
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Mitt hotellutkast' } })
  fireEvent.click(screen.getByRole('button', { name: 'Fortsätt till uppdraget' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Öppna guiden igen' }))
  expect(await screen.findByLabelText('Välj ett branschexempel')).toHaveValue('')
  expect(screen.getByRole('textbox')).toHaveValue('')
  first.unmount()
  visit()
  expect(await screen.findByLabelText('Välj ett branschexempel')).toHaveValue('')
  expect(screen.getByRole('textbox')).toHaveValue('')
})

it('ändrar inte projektformuläret på andra AI-sidor', async () => {
  visit('/ai-utveckling/automation')
  await screen.findByRole('heading', { level: 1, name: 'AI-automation' }, { timeout: 5000 })
  expect(screen.queryByLabelText('Välj ett branschexempel')).not.toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: 'Få offerter gratis' })).toHaveLength(2)
})
