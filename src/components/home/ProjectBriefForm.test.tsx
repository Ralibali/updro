import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from '@/test/router'
import { expect, it, vi } from 'vitest'
import ProjectBriefForm from './ProjectBriefForm'

vi.mock('@/hooks/usePageTracking', () => ({ trackClick: vi.fn() }))
vi.mock('@/lib/analytics', () => ({ trackLeadStarted: vi.fn(), trackOnceInSession: vi.fn() }))

function Destination() {
  const { pathname, search, state } = useLocation()
  return <p data-url={pathname + search}>{(state as { projectBrief?: string } | null)?.projectBrief}</p>
}

it('keeps the visitor’s text when their category changes and hands it to the wizard privately', () => {
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<ProjectBriefForm />} />
        <Route path="/publicera" element={<Destination />} />
      </Routes>
    </MemoryRouter>,
  )
  const field = screen.getByRole('textbox', { name: 'Beskriv ditt projekt' })
  fireEvent.click(screen.getByRole('button', { name: 'Ny hemsida' }))
  const draft = 'Vi vill öppna en webbshop för vår keramik.'
  fireEvent.change(field, { target: { value: draft } })
  fireEvent.click(screen.getByRole('button', { name: 'Webbshop' }))
  expect(field).toHaveValue(draft)
  expect(field).toHaveFocus()
  fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true })
  expect(screen.getByText(draft)).toHaveAttribute('data-url', '/publicera?kategori=E-handel')
})
