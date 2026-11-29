import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { isPrivateRoute } from '@/lib/privateSeo'

const RouteSeoGuard = () => {
  const location = useLocation();
  useLayoutEffect(() => {
    const path = location.pathname.replace(/\/+$/, '') || '/';
    for (const element of document.head.querySelectorAll<HTMLElement>('[data-updro-seo-route]')) {
      if (element.dataset.updroSeoRoute !== path) element.remove()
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
