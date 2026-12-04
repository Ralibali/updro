import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAgencyDirectory, type DirectoryAgency } from '@/hooks/useAgencyDirectory'
import BrowseAgenciesPage from './BrowseAgenciesPage'
import AgencyProfilePage from './AgencyProfilePage'

const { readPublicAgency } = vi.hoisted(() => ({ readPublicAgency: vi.fn() }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: () => ({ eq: () => ({ maybeSingle: readPublicAgency }) }) } }))

vi.mock('@/components/Navbar', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
vi.mock('@/hooks/useAgencyDirectory', () => ({ useAgencyDirectory: vi.fn() }))

const studio: DirectoryAgency = {
  id: '1', slug: 'studio-lin', profiles: { company_name: 'Studio Lin', city: 'Linköping', full_name: null, avatar_url: null },
  categories: ['UX / Webbdesign'], services: ['WordPress'], bio: null, is_verified: true,
  avg_rating: null, review_count: 0, completed_projects: 0, has_fskatt: null, credit_check_passed: null,
}
const agencies = [studio, { ...studio, id: '2', slug: 'sikt', categories: ['SEO'], services: ['Google Ads'], profiles: { ...studio.profiles!, company_name: 'Sikt', city: 'Malmö' } }]
const directory = { agencies, loading: false, error: false, retry: vi.fn() }
const useDirectory = vi.mocked(useAgencyDirectory)
beforeEach(() => useDirectory.mockReturnValue(directory))

function Address() {
  return <output data-testid="address">{useLocation().search}</output>
}
function Profile() {
  const navigate = useNavigate()
  return <button onClick={() => navigate(-1)}>Tillbaka</button>
}
function openPage(path = '/byraer', profile = <Profile />) {
  return render(<MemoryRouter initialEntries={[path]}>
    <Address />
    <Routes>
      <Route path="/byraer" element={<BrowseAgenciesPage />} />
      <Route path="/byra/:slug" element={profile} />
    </Routes>
  </MemoryRouter>)
}

describe('Byråkatalogens sökning', () => {
  it('läser söklänkar, kombinerar ord från stad och tjänst och känner igen äldre kategorinamn', () => {
    openPage('/byraer?q=linkoping+wordpress&kategori=ux-webbdesign')
    expect(screen.getByRole('searchbox', { name: 'Sök byrå' })).toHaveValue('linkoping wordpress')
    expect(screen.getByLabelText('Tjänst')).toHaveValue('webbdesign')
    expect(screen.getByRole('heading', { name: '1 byrå' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Visa profil för Studio Lin' })).toHaveAttribute('href', '/byra/studio-lin')
    expect(screen.queryByRole('link', { name: 'Visa profil för Sikt' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Jämför offerter gratis' })).toHaveAttribute('href', '/publicera?kategori=UX%2FWebbdesign')
  })

  it('behåller namn, tjänst och sökresultat när besökaren går tillbaka från en profil', () => {
    openPage('/byraer?utm_source=nyhetsbrev')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'sikt' } })
    fireEvent.change(screen.getByLabelText('Tjänst'), { target: { value: 'google-ads' } })
    fireEvent.click(screen.getByRole('link', { name: 'Visa profil för Sikt' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tillbaka' }))
    expect(screen.getByRole('searchbox')).toHaveValue('sikt')
    expect(screen.getByLabelText('Tjänst')).toHaveValue('google-ads')
    expect(screen.getByRole('heading', { name: '1 byrå' })).toBeInTheDocument()
    expect(screen.getByTestId('address')).toHaveTextContent('utm_source=nyhetsbrev&q=sikt&kategori=google-ads')
    fireEvent.click(screen.getByRole('button', { name: 'Rensa filter' }))
    expect(screen.getByTestId('address').textContent).toBe('?utm_source=nyhetsbrev')
    expect(screen.getByRole('heading', { name: '2 byråer' })).toBeInTheDocument()
  })

  it('behåller den valda tjänsten från katalogen i profilens offertlänk och länk tillbaka', async () => {
    readPublicAgency.mockResolvedValue({ data: { company_name: 'Sikt', categories: ['SEO'], services: ['Google Ads'] }, error: null })
    openPage('/byraer?q=malmo&kategori=google-ads', <AgencyProfilePage />)
    fireEvent.click(screen.getByRole('link', { name: 'Visa profil för Sikt' }))
    expect(await screen.findByRole('heading', { name: 'Sikt' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Jämför offerter' })).toHaveAttribute('href', '/publicera?kategori=Google%20Ads')
    fireEvent.click(screen.getByRole('link', { name: 'Till byråkatalogen' }))
    expect(screen.getByRole('searchbox')).toHaveValue('malmo')
    expect(screen.getByLabelText('Tjänst')).toHaveValue('google-ads')
  })

  it('för över kategorier med & i namnet även när profilen öppnas via en direktlänk', async () => {
    readPublicAgency.mockResolvedValue({ data: { company_name: 'Studio Lin', categories: ['Video & foto'] }, error: null })
    openPage('/byra/studio-lin', <AgencyProfilePage />)
    expect(await screen.findByRole('link', { name: 'Jämför offerter' })).toHaveAttribute('href', '/publicera?kategori=Video%20%26%20foto')
    expect(screen.getByRole('link', { name: 'Till byråkatalogen' })).toHaveAttribute('href', '/byraer')
  })

  it('låter besökaren återställa en sökning utan träffar och fortsätta', () => {
    openPage('/byraer?q=umea')
    expect(screen.getByRole('heading', { name: 'Ingen byrå matchar din sökning' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Visa alla byråer' }))
    expect(screen.getByRole('searchbox')).toHaveValue('')
    expect(screen.getAllByRole('link', { name: /Visa profil för/ })).toHaveLength(2)
  })

  it('visar ett laddningsfel med möjlighet till nytt försök', () => {
    useDirectory.mockReturnValue({ ...directory, agencies: [], error: true })
    openPage('/byraer?q=studio')
    expect(screen.getByRole('alert')).toHaveTextContent('Byrålistan kunde inte hämtas')
    fireEvent.click(screen.getByRole('button', { name: 'Försök igen' }))
    expect(directory.retry).toHaveBeenCalledOnce()
  })
})
