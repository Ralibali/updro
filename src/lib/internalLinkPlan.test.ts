import { expect, it } from 'vitest'
import { getAllStaticSeoRoutes, renderStaticHtml } from './seoStatic'

const routes = getAllStaticSeoRoutes()
const anchors = (path: string, target: string) => {
  const html = renderStaticHtml('<html><head></head><body><div id="root"></div></body></html>', routes.find(route => route.path === path)!)
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return [...doc.querySelectorAll('main a')].filter(link => link.getAttribute('href') === target).map(link => link.textContent)
}

it.each([
  ['/priser/google-ads', '/digital-marknadsforing/pris', 'digital marknadsföring pris per månad'],
  ['/priser/sociala-medier', '/digital-marknadsforing/pris', 'Vad kostar digital marknadsföring?'],
  ['/priser/hemsida', '/digital-marknadsforing/pris', 'Vad kostar digital marknadsföring?'],
  ['/digital-marknadsforing/content-marketing', '/digital-marknadsforing/pris', 'vad content marketing kostar per månad'],
  ['/basta-seo-byran', '/digital-marknadsforing/pris', 'vad digital marknadsföring kostar'],
  ['/google-ads', '/byraer/vasteras/google-ads', 'annonsering på Google i Västerås'],
  ['/priser/google-ads', '/byraer/vasteras/google-ads', 'vad Google Ads kostar i Västerås'],
  ['/basta-google-ads-byran', '/byraer/vasteras/google-ads', 'Google Ads-byråer i Västerås'],
  ['/byraer/orebro/google-ads', '/byraer/vasteras/google-ads', 'Google Ads-byrå i Västerås'],
  ['/seo/pris', '/priser', 'Se vad Updro kostar'],
  ['/priser', '/publicera', 'Publicera ett uppdrag gratis'],
])('%s links to %s as "%s"', (path, target, label) => {
  expect(anchors(path, target)).toContain(label)
})
