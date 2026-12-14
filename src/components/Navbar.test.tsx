import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/hooks/useAuth'
import type { UserRole } from '@/types'
import Navbar from './Navbar'

vi.mock('@/hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('./NotificationBell', () => ({ default: () => <button>Notiser</button> }))
vi.mock('./ThemeToggle', () => ({ default: () => <button>Tema</button> }))

function visit(role?: UserRole, loading = false) {
  vi.mocked(useAuth).mockReturnValue({
    user: role ? { id: role } : null,
    profile: role ? { id: role, role } : null,
    isAuthenticated: Boolean(role),
    loading,
    signOut: vi.fn(),
  } as unknown as ReturnType<typeof useAuth>)
  return render(<MemoryRouter><Navbar /></MemoryRouter>)
}

afterEach(cleanup)

describe('public navigation', () => {
  it.each([
    ['buyer', '/dashboard/buyer', 'Min arbetsyta', 'Min profil', '/dashboard/buyer/profil'],
    ['supplier', '/dashboard/supplier', 'Min arbetsyta', 'Min profil', '/dashboard/supplier/profil'],
    ['admin', '/admin', 'Administration', 'Inställningar', '/admin/installningar'],
  ] as const)('links the %s to their own workspace on desktop and mobile', async (role, home, label, profileLabel, profile) => {
    visit(role)
    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', home)
    expect(await screen.findByRole('button', { name: 'Notiser' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Öppna meny' }))
    const menu = within(screen.getByRole('dialog'))
    expect(menu.getByRole('link', { name: label })).toHaveAttribute('href', home)
    expect(menu.getByRole('link', { name: profileLabel })).toHaveAttribute('href', profile)
    fireEvent.click(menu.getByRole('link', { name: profileLabel }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows guest actions after the session is resolved', () => {
    const pending = visit(undefined, true)
    expect(screen.queryByRole('link', { name: 'Logga in' })).not.toBeInTheDocument()
    pending.unmount()
    visit()
    expect(screen.getByRole('link', { name: 'Logga in' })).toHaveAttribute('href', '/logga-in')
    fireEvent.click(screen.getByRole('button', { name: 'Öppna meny' }))
    expect(within(screen.getByRole('dialog')).getByRole('link', { name: 'Beskriv ditt projekt' })).toHaveAttribute('href', '/publicera')
  })
})
