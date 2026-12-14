/** Resolve the current route's landmark when activated, after lazy pages mount. */
export default function SkipToContent() {
  const skipNavigation = () => {
    const content = document.querySelector<HTMLElement>('main, [role="main"]')
      ?? document.querySelector<HTMLElement>('h1')
    if (!content) return

    if (!content.hasAttribute('tabindex')) content.tabIndex = -1
    content.focus({ preventScroll: true })
    content.scrollIntoView({ block: 'start' })
  }

  return <button type="button" className="skip-link" onClick={skipNavigation}>Hoppa till innehåll</button>
}
