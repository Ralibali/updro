import { useLayoutEffect } from 'react'
import { useLocation } from '@/lib/router-compat'
import { isPrivateRoute } from '@/lib/privateSeo'

const RouteSeoGuard = () => {
  const location = useLocation();
  useLayoutEffect(() => {
    const path = location.pathname.replace(/\/+$/, '') || '/';
    for (const element of document.head.querySelectorAll<HTMLElement>('[data-updro-seo-route]')) {
      if (element.dataset["updroSeoRoute"] !== path) element.remove()
    }
    // Lazy and CMS routes may still be loading. Do not retain another page's
    // canonical/social URL during that interval (including the host SPA fallback).
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (canonical) {
      try {
        const canonicalPath = new URL(canonical.href).pathname.replace(/\/+$/, '') || '/'
        if (canonicalPath !== path) {
          document.head.querySelectorAll('link[rel="canonical"], meta[property="og:url"]').forEach(node => node.remove())
        }
      } catch {
        canonical.remove()
      }
    }
    if (!isPrivateRoute(path)) return
    const applyNoindex = () => {
      let robots = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
      if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); }
      robots.content = 'noindex, nofollow';
    };
    applyNoindex();
    const timer = window.setTimeout(applyNoindex, 0);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);
  return null;
};

export default RouteSeoGuard
