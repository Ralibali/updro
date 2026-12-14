import { fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SkipToContent from './SkipToContent'

afterEach(() => vi.restoreAllMocks())

describe('SkipToContent', () => {
  it('moves keyboard focus beyond navigation to the page content', () => {
    const scrollIntoView = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView })
    render(<><SkipToContent /><header><nav><a href="/">Start</a></nav></header><main><h1>Om Updro</h1><a href="/publicera">Beskriv ditt projekt</a></main></>)

    fireEvent.click(screen.getByRole('button', { name: 'Hoppa till innehåll' }))

    expect(screen.getByRole('main')).toHaveFocus()
    expect(screen.getByRole('main')).toHaveAttribute('tabindex', '-1')
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' })
    expect(screen.getByRole('link', { name: 'Start' })).not.toHaveFocus()
  })

  it('targets the new route after client navigation and preserves an existing landmark id', () => {
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() })
    render(<MemoryRouter><SkipToContent /><nav><Link to="/publicera">Nytt projekt</Link></nav><Routes>
      <Route path="/" element={<div><main><h1>Start</h1></main></div>} />
      <Route path="/publicera" element={<main id="project-wizard" tabIndex={-1}><h1>Beskriv projektet</h1></main>} />
    </Routes></MemoryRouter>)

    fireEvent.click(screen.getByRole('button', { name: 'Hoppa till innehåll' }))
    const oldContent = screen.getByRole('main')
    fireEvent.click(screen.getByRole('link', { name: 'Nytt projekt' }))
    fireEvent.click(screen.getByRole('button', { name: 'Hoppa till innehåll' }))

    expect(screen.getByRole('main')).toHaveFocus()
    expect(screen.getByRole('main')).toHaveAttribute('id', 'project-wizard')
    expect(oldContent).not.toBeInTheDocument()
  })

  it('skips to the page heading when an editorial route has no main landmark', () => {
    const scrollIntoView = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView })
    render(<><SkipToContent /><nav><a href="/">Start</a></nav><article><h1>Så väljer du webbyrå</h1><p>Guide för ditt projekt.</p></article></>)

    fireEvent.click(screen.getByRole('button', { name: 'Hoppa till innehåll' }))

    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('tabindex', '-1')
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' })
    expect(screen.getByRole('link', { name: 'Start' })).not.toHaveFocus()
  })
})
