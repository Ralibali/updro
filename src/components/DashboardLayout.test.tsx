import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Home, Search, FileText } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import DashboardLayout from './DashboardLayout'

vi.mock('@/components/Navbar', () => ({ default: () => null }))

describe('Dashboard navigation', () => {
  it('marks only the project section on a nested project page', () => {
    render(<MemoryRouter initialEntries={['/dashboard/supplier/uppdrag/example']}>
      <DashboardLayout title="Byråkontot" navItems={[
        { label: 'Översikt', href: '/dashboard/supplier', icon: Home },
        { label: 'Uppdrag', href: '/dashboard/supplier/uppdrag', icon: Search },
        { label: 'Offerter', href: '/dashboard/supplier/offerter', icon: FileText },
      ]}><h1>Ett uppdrag</h1></DashboardLayout>
    </MemoryRouter>)
    for (const link of screen.getAllByRole('link', { name: 'Översikt' })) expect(link).not.toHaveAttribute('aria-current')
    for (const link of screen.getAllByRole('link', { name: 'Uppdrag' })) expect(link).toHaveAttribute('aria-current', 'page')
    for (const link of screen.getAllByRole('link', { name: 'Offerter' })) expect(link).not.toHaveAttribute('aria-current')
  })
  it('closes the mobile drawer after navigating and identifies the selected extra page', () => {
    const items = ['Översikt', 'Uppdrag', 'Offerter', 'Portaler', 'Meddelanden'].map((label, index) => ({
      label, href: index ? '/konto/' + index : '/konto', icon: Home,
    }))
    render(<MemoryRouter initialEntries={['/konto']}>
      <Routes><Route path="/konto/*" element={<DashboardLayout title="Byråkontot" navItems={items}><p>Arbetsyta</p></DashboardLayout>} /></Routes>
    </MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Mer' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('link', { name: 'Meddelanden' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.title).toContain('Meddelanden')
    fireEvent.click(screen.getByRole('button', { name: 'Mer' }))
    expect(within(screen.getByRole('dialog')).getByRole('link', { name: 'Meddelanden' })).toHaveAttribute('aria-current', 'page')
  })
})
