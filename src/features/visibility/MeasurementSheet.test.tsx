import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from '@/test/router';
import { expect, it } from 'vitest';
import MeasurementSheet from './MeasurementSheet';

function Brief() {
  const { state } = useLocation();
  return <p>{(state as { projectBrief?: string } | null)?.projectBrief}</p>;
}

it('jämför två egna mätvärden och tar med dem till en SEO-brief', () => {
  render(<MemoryRouter><Routes><Route path="/" element={<MeasurementSheet />} />
    <Route path="/publicera/seo" element={<Brief />} /></Routes></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Sidans fullständiga webbadress'), { target: { value: 'https://exempel.se/tjanst' } });
  fireEvent.change(screen.getByLabelText('Googles landsfilter (valfritt)'), { target: { value: 'se' } });
  const old = within(screen.getByRole('group', { name: 'Föregående period' }));
  const latest = within(screen.getByRole('group', { name: 'Vald period' }));
  fireEvent.change(old.getByLabelText('Bing-citeringar'), { target: { value: '0' } });
  fireEvent.change(latest.getByLabelText('Bing-citeringar'), { target: { value: '4' } });
  fireEvent.click(screen.getByRole('button', { name: 'Jämför perioderna' }));
  expect(screen.getByRole('row', { name: 'Bing-citeringar 0 4 +4' })).toBeInTheDocument();
  expect(screen.getByRole('row', { name: 'Google AI-klick Saknas Saknas —' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: 'Ta med jämförelsen till en SEO-brief' }));
  expect(screen.getByText(/Google landsfilter: SE/)).toHaveTextContent('Bing-citeringar: 0 → 4');
});
