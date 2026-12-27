import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from '@/test/router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PROJECT_DESCRIPTION_EXAMPLE } from '@/lib/wizardPrefill'
import { readProjectDraft } from '@/lib/projectDrafts'

const { trackLeadSubmitted, trackUppdragDetailsCompleted, invokeMock, maybeSingleMock, authState } = vi.hoisted(() => ({
  trackLeadSubmitted: vi.fn(),
  trackUppdragDetailsCompleted: vi.fn(),
  invokeMock: vi.fn(),
  maybeSingleMock: vi.fn(),
  authState: { user: null as null | { id: string; email: string }, isAuthenticated: false, profile: null as null | { role: 'buyer' | 'supplier' | 'admin' }, loading: false },
}))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    session: null,
    supplierProfile: null,
    isBuyer: false,
    isSupplier: false,
    isAdmin: false,
    isOnTrial: false,
    trialLeadsLeft: 0,
    trialDaysLeft: 0,
    trialExpired: false,
    hasActiveSubscription: false,
    canUnlockLeads: false,
    signIn: async () => ({ error: null }),
    signUp: async () => ({ error: null }),
    signOut: async () => {},
    refreshProfile: async () => {},
    ...authState,
  }),
}))

vi.mock('@/components/Navbar', () => ({ default: () => <nav>Nav</nav> }))
vi.mock('@/components/Footer', () => ({ default: () => <footer>Footer</footer> }))
vi.mock('@/hooks/usePageTracking', () => ({ trackClick: () => {} }))
vi.mock('@/lib/analytics', () => ({
  trackLeadStarted: () => {},
  trackLeadSubmitted,
  trackOnceInSession: (_key: string, fn: () => void) => fn(),
  trackCategorySelected: () => {},
  trackUppdragDetailsCompleted,
}))

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke: invokeMock },
    from: () => ({
      insert: () => ({ select: () => ({ maybeSingle: maybeSingleMock }) }),
    }),
    rpc: async () => ({ error: null }),
  },
}))

import ProjectWizardV2 from './ProjectWizardV2'

beforeEach(() => {
  // Unsent briefs persist on the device; each test starts without one.
  localStorage.clear()
  authState.user = null
  authState.isAuthenticated = false
  authState.profile = null
  authState.loading = false
  maybeSingleMock.mockReset().mockResolvedValue({ data: null, error: null })
})

afterEach(() => vi.restoreAllMocks())

const renderWizard = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/publicera" element={<ProjectWizardV2 />} />
        <Route path="/publicera/:kategori" element={<ProjectWizardV2 />} />
      </Routes>
    </MemoryRouter>,
  )

const fillDescription = () => {
  fireEvent.change(screen.getByLabelText(/Beskriv uppdraget/), {
    target: { value: 'Ny hemsida med bokning.' },
  })
}

describe('brief from the homepage', () => {
  it('restores a receipt after a host redirect and only for a submission saved in this tab', () => {
    sessionStorage.setItem('updro:project-receipt:fixture', 'sent')
    const page = renderWizard('/publicera#mottaget-fixture')
    expect(screen.getByRole('heading', { name: 'Ditt uppdrag är mottaget' })).toBeInTheDocument()
    expect(screen.getByText('En bekräftelse har skickats till e-postadressen du angav.')).toBeInTheDocument()
    page.unmount()
    sessionStorage.removeItem('updro:project-receipt:fixture')
    renderWizard('/publicera#mottaget-fixture')
    expect(screen.getByLabelText(/Beskriv uppdraget/)).toHaveValue('')
  })
  it('takes a complete brief to budget and contact and preserves edits after reloading the same entry', () => {
    const brief = 'Vår webbshop behöver en koppling till {lager}.\n'.repeat(60)
    const entry = { pathname: '/publicera', search: '?kategori=E-handel', key: 'from-home', state: { projectBrief: brief } }
    const openEntry = () => render(<MemoryRouter initialEntries={[entry]}><ProjectWizardV2 /></MemoryRouter>)
    const first = openEntry()
    expect(screen.getByRole('heading', { name: 'Budget och kontakt' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Tillbaka' }))
    expect(screen.getByLabelText(/Beskriv uppdraget/)).toHaveValue(brief)
    fireEvent.change(screen.getByLabelText(/Beskriv uppdraget/), { target: { value: brief + 'Vi använder Shopify.' } })
    first.unmount()
    openEntry()
    fireEvent.click(screen.getByRole('button', { name: 'Tillbaka' }))
    expect(screen.getByLabelText(/Beskriv uppdraget/)).toHaveValue(brief + 'Vi använder Shopify.')
  })
})

describe('ProjectWizardV2 page metadata', () => {
  it.each(['/publicera', '/publicera/seo'])('replaces inherited article metadata on %s', (path) => {
    document.title = 'En tidigare artikel'
    document.head.querySelectorAll('link[rel="canonical"]').forEach(element => element.remove())
    const previousCanonical = document.createElement('link')
    previousCanonical.rel = 'canonical'
    previousCanonical.href = 'https://updro.se/artiklar/foregaende-artikel'
    document.head.appendChild(previousCanonical)

    renderWizard(path)

    expect(document.title).toBe('Publicera uppdrag – få offerter från digitala byråer | Updro')
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1)
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute('href', `https://updro.se${path}`)
    expect(document.head.querySelector('meta[property="og:type"]')).toHaveAttribute('content', 'website')
    expect(document.head.querySelector('meta[property="og:url"]')).toHaveAttribute('content', `https://updro.se${path}`)
  })
})

const goToStep2 = () => {
  fillDescription()
  const category = screen.getByRole('button', { name: /Webbutveckling/ })
  if (category.getAttribute('aria-pressed') !== 'true') {
    fireEvent.click(category)
  }
  fireEvent.click(screen.getByRole('button', { name: /Nästa/ }))
}

describe('ProjectWizardV2 step 1 helper/placeholder', () => {
  it('visar ett konkret exempel i fältet och ett separat skrivtips', () => {
    renderWizard('/publicera')

    expect(screen.getByLabelText(/Beskriv uppdraget/)).toHaveAttribute(
      'placeholder',
      PROJECT_DESCRIPTION_EXAMPLE,
    )
    expect(screen.getByText(/Ta gärna med mål, omfattning och önskad tidsplan/)).toBeInTheDocument()
    expect(screen.queryByText(/minst 10 tecken/i)).not.toBeInTheDocument()
  })

  it('visar inte AI-assistenten – bara beskrivningsfält, kategori och Nästa', () => {
    renderWizard('/publicera')

    expect(screen.getByLabelText(/Beskriv uppdraget/)).toBeInTheDocument()
    expect(screen.getByText('Kategori *')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Nästa/ })).toBeInTheDocument()
    expect(screen.queryByText('AI-projektassistent')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Få AI-förslag/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Förbättra beskrivningen med AI/ })).not.toBeInTheDocument()
  })
})

describe('ProjectWizardV2 step 1 category', () => {
  it('håller Nästa inaktiverad utan kategori, även med tillräcklig beskrivning', () => {
    renderWizard('/publicera')
    fillDescription()

    expect(screen.getByRole('button', { name: /Nästa/ })).toBeDisabled()
    expect(screen.getByText('Välj en kategori för att fortsätta.')).toBeInTheDocument()
  })

  it('låter mobilens kategoriväljare aktivera Nästa och behåller valet vid en breddändring', () => {
    renderWizard('/publicera')
    fillDescription()
    fireEvent.change(screen.getByRole('combobox', { name: 'Kategori *' }), { target: { value: 'SEO' } })
    expect(screen.getByRole('button', { name: 'SEO' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Nästa' })).toBeEnabled()
  })

  it('låter köparen välja kategori på steg 1 och då aktivera Nästa', () => {
    renderWizard('/publicera')
    fillDescription()
    fireEvent.click(screen.getByRole('button', { name: /Webbutveckling/ }))

    expect(screen.getByRole('button', { name: /Webbutveckling/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Nästa/ })).toBeEnabled()
  })
})

describe('ProjectWizardV2 category prefill', () => {
  it('förväljer Webbutveckling från /publicera/webbutveckling', () => {
    renderWizard('/publicera/webbutveckling')
    fillDescription()

    expect(screen.getByRole('button', { name: /Webbutveckling/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Nästa/ })).toBeEnabled()
  })

  it('förväljer kategori från ?kategori= som tidigare', () => {
    renderWizard('/publicera?kategori=SEO')

    expect(screen.getByRole('button', { name: /^SEO$/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Webbutveckling/ })).toHaveAttribute('aria-pressed', 'false')
  })

  it('behåller ?beskrivning= och låter query-kategori vinna över sökväg', () => {
    renderWizard('/publicera/webbutveckling?kategori=SEO&beskrivning=Vi%20beh%C3%B6ver%20hj%C3%A4lp%20med%20s%C3%B6k')

    expect(screen.getByLabelText(/Beskriv uppdraget/)).toHaveValue('Vi behöver hjälp med sök')
    expect(screen.getByRole('button', { name: /^SEO$/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Nästa/ })).toBeEnabled()
  })
})

describe('ProjectWizardV2 Uppdrag Details Completed timing', () => {
  beforeEach(() => {
    trackUppdragDetailsCompleted.mockReset()
  })

  it('fyrar inte på land/hydrate när kategori är förifylld och budget/start har default', () => {
    renderWizard('/publicera/webbutveckling')

    expect(trackUppdragDetailsCompleted).not.toHaveBeenCalled()
  })

  it('fyrar en gång när köparen går vidare med beskrivning + kategori via Nästa', () => {
    renderWizard('/publicera/webbutveckling')
    fillDescription()
    fireEvent.click(screen.getByRole('button', { name: /Nästa/ }))

    expect(trackUppdragDetailsCompleted).toHaveBeenCalledTimes(1)
    expect(trackUppdragDetailsCompleted).toHaveBeenCalledWith({
      category: 'Webbutveckling',
      budgetRange: 'unknown',
    })
  })

  it('fyrar inte när beskrivningen är för kort även om kategori är förifylld', () => {
    renderWizard('/publicera/webbutveckling')
    fireEvent.change(screen.getByLabelText(/Beskriv uppdraget/), {
      target: { value: 'kort' },
    })

    expect(screen.getByRole('button', { name: /Nästa/ })).toBeDisabled()
    expect(trackUppdragDetailsCompleted).not.toHaveBeenCalled()
  })
})

describe('ProjectWizardV2 step 2 budget/start defaults', () => {
  it('förväljer Vet ej / Diskuteras och Flexibelt, utan kategorirutnät', () => {
    renderWizard('/publicera')
    goToStep2()

    expect(screen.getByRole('button', { name: /Vet ej \/ Diskuteras/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Flexibelt/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByText('Kategori *')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Webbutveckling/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Fyll i giltig e-post för att skicka/)).toBeInTheDocument()
  })

  it('låter köparen byta budget och start', () => {
    renderWizard('/publicera')
    goToStep2()

    fireEvent.click(screen.getByRole('button', { name: /Under 10 000 kr/ }))
    fireEvent.click(screen.getByRole('button', { name: /Snarast möjligt/ }))

    expect(screen.getByRole('button', { name: /Under 10 000 kr/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Vet ej \/ Diskuteras/ })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: /Snarast möjligt/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Flexibelt/ })).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('ProjectWizardV2 from the price calculator', () => {
  const calculatorBrief = 'Vi behöver hjälp med företagshemsida, cirka 5 sidor. Ambitionsnivå: Professionell standard. Önskade funktioner: Bokningssystem. Updros kalkylator gav riktpriset 43 000–62 000 kr. Vi vill få en offert utifrån vårt behov.'
  const calculatorPath = `/publicera?${new URLSearchParams({ kategori: 'Webbutveckling', beskrivning: calculatorBrief, budget: '50k_150k' })}`

  beforeEach(() => {
    invokeMock.mockReset()
    trackLeadSubmitted.mockReset()
    localStorage.clear()
  })

  it('förväljer budgeten från kalkylatorn, säger varför och skickar den med uppdraget', async () => {
    invokeMock.mockResolvedValueOnce({ data: { success: true, project_id: 'calc-1', email_sent: true }, error: null })
    renderWizard(calculatorPath)

    expect(screen.getByLabelText(/Beskriv uppdraget/)).toHaveValue(calculatorBrief)
    expect(screen.getByText(/Lägg gärna till vad företaget gör/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Nästa/ }))

    expect(screen.getByRole('button', { name: /50 000 – 150 000 kr/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Vet ej \/ Diskuteras/ })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText(/Förvald utifrån kalkylatorns riktpris/)).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/E-post/), { target: { value: 'anna@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /Granska uppdraget/ }))
    expect(screen.getByText('50 000 – 150 000 kr')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Skicka uppdrag gratis/ }))

    await waitFor(() => expect(invokeMock).toHaveBeenCalledWith('submit-guest-lead', expect.objectContaining({
      body: expect.objectContaining({ budget_range: '50k_150k', category: 'Webbutveckling' }),
    })))
  })

  it('tar bort förklaringen när köparen väljer en annan budget', () => {
    renderWizard(calculatorPath)
    fireEvent.click(screen.getByRole('button', { name: /Nästa/ }))
    fireEvent.click(screen.getByRole('button', { name: /10 000 – 50 000 kr/ }))

    expect(screen.getByRole('button', { name: /10 000 – 50 000 kr/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByText(/Förvald utifrån kalkylatorns riktpris/)).not.toBeInTheDocument()
  })

  it('sparar inget utkast för en orörd länk från kalkylatorn', () => {
    renderWizard(calculatorPath)
    expect(readProjectDraft()).toBeNull()
  })

  it('öppnar formuläret överst även när köparen kom från mitten av en lång sida', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    renderWizard(calculatorPath)
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('låter ett kvitto i adressen behålla sin position', () => {
    sessionStorage.setItem('updro:project-receipt:keep-position', 'sent')
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    renderWizard('/publicera#mottaget-keep-position')
    expect(screen.getByRole('heading', { name: 'Ditt uppdrag är mottaget' })).toBeInTheDocument()
    expect(scrollTo).not.toHaveBeenCalled()
    sessionStorage.removeItem('updro:project-receipt:keep-position')
  })

  it('ignorerar en okänd budget i länken', () => {
    renderWizard(`/publicera?${new URLSearchParams({ kategori: 'Webbutveckling', beskrivning: calculatorBrief, budget: '{budget}' })}`)
    expect(screen.queryByText(/Lägg gärna till vad företaget gör/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Nästa/ }))
    expect(screen.getByRole('button', { name: /Vet ej \/ Diskuteras/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByText(/Förvald utifrån kalkylatorns riktpris/)).not.toBeInTheDocument()
  })
})

describe('ProjectWizardV2 review gate', () => {
  beforeEach(() => {
    trackLeadSubmitted.mockReset()
    invokeMock.mockReset()
    localStorage.clear()
  })

  const reviewButton = () => screen.getByRole('button', { name: /Granska uppdraget/ })

  it('håller namnfältet synligt men valfritt', () => {
    renderWizard('/publicera')
    goToStep2()

    const nameField = screen.getByLabelText(/Namn/)
    expect(nameField).toBeInTheDocument()
    expect(nameField).toHaveValue('')
    expect(screen.getByText('Namn (valfritt)')).toBeInTheDocument()
    expect(screen.queryByText('Namn *')).not.toBeInTheDocument()
  })

  it('håller Skicka inaktiverad utan giltig e-post, även med tomt namn', () => {
    renderWizard('/publicera')
    goToStep2()

    expect(screen.getByLabelText(/Namn/)).toHaveValue('')
    expect(reviewButton()).toBeDisabled()
    expect(screen.getByText(/Fyll i giltig e-post för att skicka/)).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/E-post/), { target: { value: 'inte-en-epost' } })
    expect(reviewButton()).toBeDisabled()
    expect(screen.getByText(/Fyll i giltig e-post för att skicka/)).toBeInTheDocument()
  })

  it('aktiverar Skicka med enbart giltig e-post när namn är tomt', () => {
    renderWizard('/publicera')
    goToStep2()

    fireEvent.change(screen.getByLabelText(/Namn/), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText(/E-post/), { target: { value: 'anna@example.com' } })

    expect(screen.getByLabelText(/Namn/)).toHaveValue('')
    expect(reviewButton()).toBeEnabled()
    expect(screen.queryByText(/Fyll i giltig e-post för att skicka/)).not.toBeInTheDocument()
  })

  it('anropar trackLeadSubmitted efter lyckat gästskick utan namn', async () => {
    invokeMock.mockResolvedValueOnce({
      data: { success: true, project_id: 'proj-1', email_sent: true },
      error: null,
    })
    renderWizard('/publicera')
    goToStep2()
    fireEvent.change(screen.getByLabelText(/E-post/), { target: { value: 'anna@example.com' } })
    fireEvent.click(reviewButton())
    expect(invokeMock).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: /Granska/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Skicka uppdrag gratis/ }))

    await waitFor(() => {
      expect(invokeMock).toHaveBeenCalledWith('submit-guest-lead', expect.objectContaining({
        body: expect.objectContaining({
          email: 'anna@example.com',
          full_name: '',
        }),
      }))
      expect(trackLeadSubmitted).toHaveBeenCalledWith({
        source: 'publicera',
        category: 'Webbutveckling',
        userType: 'guest',
        budgetRange: 'unknown',
      })
    })
    expect(screen.getByText('Ditt uppdrag är mottaget')).toBeInTheDocument()
  })
})


describe('ProjectWizardV2 recovery and mobile navigation', () => {
  beforeEach(() => {
    invokeMock.mockReset()
    trackLeadSubmitted.mockReset()
    localStorage.clear()
  })

  const prepareSubmission = () => {
    renderWizard('/publicera/webbutveckling')
    goToStep2()
    fireEvent.change(screen.getByLabelText(/E-post/), { target: { value: 'anna@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /Granska uppdraget/ }))
  }

  it('accepts exactly ten trimmed characters and focuses each step heading', () => {
    renderWizard('/publicera/webbutveckling')
    fireEvent.change(screen.getByLabelText(/Beskriv uppdraget/), { target: { value: '  Ny hemsida  ' } })
    expect(screen.getByLabelText(/Beskriv uppdraget/)).toHaveAttribute('aria-invalid', 'false')
    fireEvent.click(screen.getByRole('button', { name: /Nästa/ }))
    expect(screen.getByRole('heading', { name: 'Budget och kontakt' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: /Tillbaka/ }))
    expect(screen.getByRole('heading', { name: 'Vad behöver du hjälp med?' })).toHaveFocus()
    expect(screen.getByLabelText(/Beskriv uppdraget/)).toHaveValue('  Ny hemsida  ')
  })

  it('shows a saved guest lead with email failure honestly', async () => {
    invokeMock.mockResolvedValueOnce({ data: { success: true, project_id: 'saved-123', email_sent: false }, error: null })
    prepareSubmission()
    fireEvent.click(screen.getByRole('button', { name: /Skicka uppdrag gratis/ }))
    expect(await screen.findByText(/bekräftelsemejlet kunde inte skickas/)).toBeInTheDocument()
    expect(screen.queryByText('Förfrågan är sparad i ditt konto.')).not.toBeInTheDocument()
    expect(trackLeadSubmitted).toHaveBeenCalledTimes(1)
  })

  it('submits successfully when both reads and writes to storage fail', async () => {
    invokeMock.mockResolvedValueOnce({ data: { success: true, project_id: 'saved-123', email_sent: true }, error: null })
    prepareSubmission()
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota') })
    fireEvent.click(screen.getByRole('button', { name: /Skicka uppdrag gratis/ }))
    expect(await screen.findByText('Ditt uppdrag är mottaget')).toBeInTheDocument()
    expect(invokeMock).toHaveBeenCalledTimes(1)
    expect(trackLeadSubmitted).toHaveBeenCalledTimes(1)
  })

  it('preserves data and allows retry after a failed request without recording a conversion', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    invokeMock.mockResolvedValueOnce({ data: null, error: { message: 'Tillfälligt fel' } })
    prepareSubmission()
    fireEvent.click(screen.getByRole('button', { name: /Skicka uppdrag gratis/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Tillfälligt fel')
    expect(screen.getByText('anna@example.com')).toBeInTheDocument()
    expect(trackLeadSubmitted).not.toHaveBeenCalled()
    invokeMock.mockResolvedValueOnce({ data: { success: true, project_id: 'retry-123', email_sent: true }, error: null })
    fireEvent.click(screen.getByRole('button', { name: /Skicka uppdrag gratis/ }))
    expect(await screen.findByText('Ditt uppdrag är mottaget')).toBeInTheDocument()
    expect(trackLeadSubmitted).toHaveBeenCalledTimes(1)
  })

  it('shows the reason supplied by the intake service', async () => {
    const error = 'Ett uppdrag har nyligen skickats från denna e-postadress. Vänta en stund.'
    invokeMock.mockResolvedValueOnce({ data: null, error: {
      message: 'Edge Function returned a non-2xx status code', context: new Response(JSON.stringify({ error }), { status: 429 }),
    } })
    prepareSubmission()
    fireEvent.click(screen.getByRole('button', { name: /Skicka uppdrag gratis/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(error)
  })

  it('keeps a confirmed submission on the receipt if conversion tracking fails', async () => {
    invokeMock.mockResolvedValueOnce({ data: { project_id: 'saved', email_sent: true }, error: null })
    trackLeadSubmitted.mockImplementationOnce(() => { throw new Error('tracker unavailable') })
    prepareSubmission()
    fireEvent.click(screen.getByRole('button', { name: /Skicka uppdrag gratis/ }))
    expect(await screen.findByRole('heading', { name: 'Ditt uppdrag är mottaget' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('does not count a success response without a persisted project as a conversion', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    invokeMock.mockResolvedValueOnce({ data: { success: true }, error: null })
    prepareSubmission()
    fireEvent.click(screen.getByRole('button', { name: /Skicka uppdrag gratis/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('kunde inte bekräfta')
    expect(trackLeadSubmitted).not.toHaveBeenCalled()
  })
})

describe('ProjectWizardV2 buyer lead confirmation', () => {
  beforeEach(() => {
    authState.user = { id: 'buyer-1', email: 'buyer@example.com' }
    authState.isAuthenticated = true
    authState.profile = { role: 'buyer' }
    trackLeadSubmitted.mockReset()
    localStorage.clear()
  })

  const submitBuyer = () => {
    renderWizard('/publicera/webbutveckling')
    goToStep2()
    fireEvent.click(screen.getByRole('button', { name: /Granska uppdraget/ }))
    fireEvent.click(screen.getByRole('button', { name: /Skicka/ }))
  }

  it('does not confirm or count a buyer lead when the saved project is missing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    submitBuyer()

    expect(await screen.findByRole('alert')).toHaveTextContent('kunde inte bekräfta')
    expect(screen.queryByText('Ditt uppdrag är mottaget')).not.toBeInTheDocument()
    expect(trackLeadSubmitted).not.toHaveBeenCalled()
  })

  it('counts one confirmed buyer lead after the persisted project is returned', async () => {
    maybeSingleMock.mockResolvedValueOnce({ data: { id: 'saved-buyer-project' }, error: null })
    submitBuyer()

    expect(await screen.findByText('Ditt uppdrag är mottaget')).toBeInTheDocument()
    expect(trackLeadSubmitted).toHaveBeenCalledTimes(1)
    expect(trackLeadSubmitted).toHaveBeenCalledWith({
      source: 'publicera', category: 'Webbutveckling', userType: 'buyer', budgetRange: 'unknown',
    })
  })
})

describe('publication account eligibility', () => {
  it.each([
    ['supplier', '/dashboard/supplier'],
    ['admin', '/admin'],
  ] as const)('keeps a %s brief editable but prevents publishing it as a buyer', (role, destination) => {
    authState.user = { id: 'non-buyer', email: 'account@example.test' }
    authState.isAuthenticated = true
    authState.profile = { role }
    invokeMock.mockClear()
    renderWizard('/publicera/webbutveckling')
    goToStep2()
    fireEvent.click(screen.getByRole('button', { name: /Granska uppdraget/ }))
    expect(screen.getByRole('heading', { name: 'Publicera från ett beställarkonto' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Till min arbetsyta' })).toHaveAttribute('href', destination)
    const submit = screen.getByRole('button', { name: 'Skicka in gratis' })
    expect(submit).toBeDisabled()
    fireEvent.click(submit)
    expect(maybeSingleMock).not.toHaveBeenCalled()
    expect(invokeMock).not.toHaveBeenCalled()
    expect(readProjectDraft()?.description).toBe('Ny hemsida med bokning.')
    fireEvent.click(screen.getByRole('button', { name: 'Redigera beskrivning och kategori' }))
    expect(screen.getByLabelText(/Beskriv uppdraget/)).toHaveValue('Ny hemsida med bokning.')
  })

  it('does not send a guest submission before the current account has finished loading', () => {
    authState.loading = true
    invokeMock.mockClear()
    renderWizard('/publicera/webbutveckling')
    goToStep2()
    fireEvent.change(screen.getByLabelText('E-post *'), { target: { value: 'user@example.test' } })
    fireEvent.click(screen.getByRole('button', { name: /Granska uppdraget/ }))
    expect(screen.getByText('Kontrollerar ditt konto innan uppdraget kan skickas.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Skicka uppdrag gratis' })).toBeDisabled()
    expect(invokeMock).not.toHaveBeenCalled()
  })
})

describe('Google Ads lead regression', () => {
  it('keeps the category and brief through back/next and sends Google Ads to the server', async () => {
    localStorage.clear()
    invokeMock.mockReset().mockResolvedValue({ data: { success: true, project_id: 'google-ads-project', email_sent: true }, error: null })
    renderWizard('/publicera?kategori=Google%20Ads&beskrivning=Vi%20beh%C3%B6ver%20Google%20Ads')
    expect(screen.getByRole('button', { name: /Google Ads/ })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: /Nästa/ }))
    expect(screen.getByLabelText('Webbplats')).not.toBeVisible()
    expect(screen.getByRole('link', { name: /Läs om oss/ })).toHaveAttribute('target', '_blank')
    fireEvent.change(screen.getByLabelText(/E-post/), { target: { value: 'lead@example.test' } })
    fireEvent.click(screen.getByRole('button', { name: /Tillbaka/ }))
    expect(screen.getByLabelText(/Beskriv uppdraget/)).toHaveValue('Vi behöver Google Ads')
    expect(screen.getByRole('button', { name: /Google Ads/ })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: /Nästa/ }))
    expect(screen.getByLabelText(/E-post/)).toHaveValue('lead@example.test')
    fireEvent.click(screen.getByRole('button', { name: /Granska uppdraget/ }))
    fireEvent.click(screen.getByRole('button', { name: /Skicka uppdrag gratis/ }))
    await waitFor(() => expect(invokeMock).toHaveBeenCalledWith('submit-guest-lead', { body: expect.objectContaining({ category: 'Google Ads', description: 'Vi behöver Google Ads', title: 'Vi behöver Google Ads' }) }))
  })
})

describe('ProjectWizardV2 category icons', () => {
  it('visar en ikon per kategori oavsett ordning', () => {
    renderWizard('/publicera')
    for (const name of [/^SEO$/, /Google Ads/, /IT-konsult/, /Video & foto/]) {
      expect(screen.getByRole('button', { name }).querySelector('svg')).not.toBeNull()
    }
    expect(screen.getByRole('button', { name: /^SEO$/ }).querySelector('svg')).toHaveClass('lucide-search')
    expect(screen.getByRole('button', { name: /Google Ads/ }).querySelector('svg')).toHaveClass('lucide-target')
    expect(screen.getByRole('button', { name: /IT-konsult/ }).querySelector('svg')).toHaveClass('lucide-monitor')
  })
})

describe('ProjectWizardV2 unsent draft', () => {
  it('återställer briefen efter omladdning utan att spara kontaktuppgifter', () => {
    const first = renderWizard('/publicera')
    fillDescription()
    fireEvent.click(screen.getByRole('button', { name: /Webbutveckling/ }))
    fireEvent.click(screen.getByRole('button', { name: /Nästa/ }))
    fireEvent.click(screen.getByRole('button', { name: /Under 10 000 kr/ }))
    fireEvent.change(screen.getByLabelText(/E-post/), { target: { value: 'anna@example.com' } })
    first.unmount()

    expect(localStorage.getItem('updro:project-draft:v1')).not.toContain('anna@example.com')

    renderWizard('/publicera')
    expect(screen.getByText(/återställt ditt utkast/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Beskriv uppdraget/)).toHaveValue('Ny hemsida med bokning.')
    expect(screen.getByRole('button', { name: /Webbutveckling/ })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: /Nästa/ }))
    expect(screen.getByRole('button', { name: /Under 10 000 kr/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText(/E-post/)).toHaveValue('')
  })

  it('låter besökaren börja om och glömmer utkastet', () => {
    const first = renderWizard('/publicera')
    fillDescription()
    first.unmount()

    renderWizard('/publicera')
    fireEvent.click(screen.getByRole('button', { name: 'Börja om' }))
    expect(screen.getByLabelText(/Beskriv uppdraget/)).toHaveValue('')
    expect(screen.queryByText(/återställt ditt utkast/)).not.toBeInTheDocument()
    expect(localStorage.getItem('updro:project-draft:v1')).toBeNull()
  })

  it('låter förifylld beskrivning och kategori i länken vinna över ett äldre utkast', () => {
    const first = renderWizard('/publicera')
    fillDescription()
    fireEvent.click(screen.getByRole('button', { name: /Webbutveckling/ }))
    first.unmount()

    renderWizard('/publicera?kategori=SEO&beskrivning=Vi%20beh%C3%B6ver%20SEO')
    expect(screen.queryByText(/återställt ditt utkast/)).not.toBeInTheDocument()
    expect(screen.getByLabelText(/Beskriv uppdraget/)).toHaveValue('Vi behöver SEO')
    expect(screen.getByRole('button', { name: /^SEO$/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('rensar utkastet när uppdraget har skickats', async () => {
    invokeMock.mockReset().mockResolvedValueOnce({ data: { success: true, project_id: 'draft-done', email_sent: true }, error: null })
    renderWizard('/publicera/webbutveckling')
    goToStep2()
    fireEvent.change(screen.getByLabelText(/E-post/), { target: { value: 'anna@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /Granska uppdraget/ }))
    expect(localStorage.getItem('updro:project-draft:v1')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Skicka uppdrag gratis/ }))

    expect(await screen.findByText('Ditt uppdrag är mottaget')).toBeInTheDocument()
    expect(localStorage.getItem('updro:project-draft:v1')).toBeNull()
  })
})

describe('price guide and agency tip', () => {
  const submitAsGuest = async (path: string) => {
    invokeMock.mockReset().mockResolvedValue({ data: { project_id: 'p1', email_sent: true }, error: null })
    renderWizard(path)
    goToStep2()
    fireEvent.click(screen.getByRole('button', { name: /Standard.*45 000 – 90 000 kr/ }))
    expect(screen.getByRole('button', { name: '50 000 – 150 000 kr' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.change(screen.getByLabelText('E-post *'), { target: { value: 'kund@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /Granska uppdraget/ }))
    fireEvent.click(screen.getByRole('button', { name: /Skicka uppdrag gratis/ }))
    await waitFor(() => expect(invokeMock).toHaveBeenCalled())
    return invokeMock.mock.calls[0]![1].body
  }

  it('fills in the budget from the price level and credits the agency without cookie consent', async () => {
    const body = await submitAsGuest('/publicera?tips=a1b2c3d4')
    expect(body.budget_range).toBe('50k_150k')
    expect(body.latest_touch).toMatchObject({ source: 'byratips', campaign: 'a1b2c3d4' })
  })

  it('saves no source for a buyer without a tip or consent', async () => {
    const body = await submitAsGuest('/publicera')
    expect(body.latest_touch).toBeNull()
    expect(screen.queryByText(/En byrå har tipsat dig/)).not.toBeInTheDocument()
  })
})
