import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AcquisitionFunnel from './AcquisitionFunnel'

const mocks = vi.hoisted(() => ({ from: vi.fn() }))

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: mocks.from },
}))

type QueryResult = { data?: unknown; count?: number | null; error: unknown }
let responses: Record<string, QueryResult | Promise<QueryResult>>
const clients: QueryClient[] = []

const renderFunnel = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })
  clients.push(client)
  render(<QueryClientProvider client={client}><AcquisitionFunnel /></QueryClientProvider>)
  return client
}

beforeEach(() => {
  vi.clearAllMocks()
  responses = {
    page_views: { data: [
      { path: '/', session_id: 'session-one' },
      { path: '/publicera', session_id: 'session-one' },
      { path: '/', session_id: 'session-two' },
    ], error: null },
    click_events: { data: [
      { event_name: 'lead_started', session_id: 'session-one' },
      { event_name: 'lead_step_completed', session_id: 'session-one' },
      { event_name: 'lead_submitted', session_id: 'session-one' },
    ], error: null },
    projects: { data: null, count: 3, error: null },
    project_attribution: { data: [], error: null },
    project_outcomes: { data: [], error: null },
  }
  mocks.from.mockImplementation((table: string) => ({
    select: vi.fn().mockReturnValue({
      gte: vi.fn().mockImplementation(() => Promise.resolve(responses[table])),
    }),
  }))
})

afterEach(() => {
  cleanup()
  clients.splice(0).forEach(client => client.clear())
})

describe('AcquisitionFunnel', () => {
  it('keeps the project total separate from reported hires', async () => {
    renderFunnel()
    expect(await screen.findByText('3 projekt registrerades i databasen under perioden.')).toBeVisible()
    expect(within(screen.getByRole('group', { name: 'Projekt i databasen' })).getByText('3')).toBeVisible()
    expect(within(screen.getByRole('group', { name: 'Projekt med rapporterat anlitande' })).getByText('0')).toBeVisible()
    expect(screen.queryByText(/inga projekt/i)).not.toBeInTheDocument()
  })

  it('labels the recorded step as budget and contact instead of the final step', async () => {
    renderFunnel()
    const step = await screen.findByRole('group', { name: 'Nådde budget och kontakt' })
    expect(within(step).getByText('1')).toBeVisible()
    expect(screen.queryByText('Nådde sista steget')).not.toBeInTheDocument()
  })

  it('does not present unrelated session, project and outcome totals as conversion rates', async () => {
    responses["project_outcomes"] = { data: [{ outcome: 'hired' }], error: null }
    renderFunnel()
    await screen.findByText('3 projekt registrerades i databasen under perioden.')
    expect(within(screen.getByRole('group', { name: 'Uppmätta sessioner' })).getByText('2')).toBeVisible()
    expect(within(screen.getByRole('group', { name: 'Projekt med rapporterat anlitande' })).getByText('1')).toBeVisible()
    expect(screen.getByText(/samtycke till statistik/)).toBeVisible()
    expect(screen.getByText(/separata antal för perioden/)).toBeVisible()
    expect(screen.queryByText(/% av besökare|besök-till-projekt-konvertering/i)).not.toBeInTheDocument()
  })

  it.each([
    ['page_views', 'Uppmätta sessioner', 'trafik'],
    ['click_events', 'Startade leadflödet', 'formulärsteg'],
    ['projects', 'Projekt i databasen', 'projektantal'],
    ['project_outcomes', 'Projekt med rapporterat anlitande', 'projektutfall'],
  ])('shows a failed %s query as unknown instead of zero', async (table, label, source) => {
    responses[table] = { data: null, count: null, error: new Error('Unavailable') }
    renderFunnel()
    expect(await screen.findByText(`Kunde inte hämta ${source}. Berörda antal visas som okända.`)).toBeVisible()
    const group = screen.getByRole('group', { name: label })
    expect(within(group).getByText('Okänt')).toBeVisible()
    expect(within(group).queryByText('0')).not.toBeInTheDocument()
  })

  it('does not turn a missing exact project count into a measured zero', async () => {
    responses["projects"] = { data: null, count: null, error: null }
    renderFunnel()
    expect(await screen.findByText('Projektantalet kunde inte hämtas och är okänt.')).toBeVisible()
    expect(screen.queryByText('0 projekt registrerades i databasen under perioden.')).not.toBeInTheDocument()
  })

  it('does not classify a failed attribution query as unknown or organic traffic', async () => {
    responses["project_attribution"] = { data: null, error: new Error('Unavailable') }
    renderFunnel()
    expect(await screen.findByText('Projektens källor kunde inte hämtas. Fördelningen är okänd.')).toBeVisible()
    expect(screen.getByText('3 projekt registrerades i databasen under perioden.')).toBeVisible()
    expect(screen.queryByText('Uppgift saknas')).not.toBeInTheDocument()
    expect(screen.queryByText(/Ingen källinformation är registrerad/)).not.toBeInTheDocument()
  })

  it('waits for the outcome query instead of briefly reporting zero hires', async () => {
    responses["project_outcomes"] = new Promise(() => {})
    const client = renderFunnel()
    await waitFor(() => expect(client.isFetching()).toBe(1))
    expect(screen.getByText('Hämtar förvärvsdata…')).toBeVisible()
    expect(screen.queryByRole('group', { name: 'Projekt med rapporterat anlitande' })).not.toBeInTheDocument()
  })

  it('counts unique observed sessions and excludes rows without a session identifier', async () => {
    responses["page_views"] = { data: [
      { path: '/', session_id: 'session-one' },
      { path: '/publicera', session_id: 'session-one' },
      { path: '/publicera', session_id: null },
      { path: '/', session_id: '' },
    ], error: null }
    renderFunnel()
    const sessions = await screen.findByRole('group', { name: 'Uppmätta sessioner' })
    expect(within(sessions).getByText('1')).toBeVisible()
    expect(within(screen.getByRole('group', { name: 'Såg formuläret' })).getByText('1')).toBeVisible()
  })
})
