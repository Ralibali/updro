import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, NavLink } from '@/lib/router-compat'
import { ChevronDown, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Logo from '@/components/Logo'
import { useAuth } from '@/hooks/useAuth'
import ThemeToggle from '@/components/ThemeToggle'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { CATEGORY_NAV_LINKS } from '@/lib/categoryNavLinks'
import { ROLE_HOME } from '@/lib/authRedirect'

const NotificationBell = lazy(() => import('@/components/NotificationBell'))

const publicLinks = [
  { to: '/byraer', label: 'Hitta byrå' },
  { to: '/for-byraer', label: 'För byråer' },
  { to: '/om-oss', label: 'Om Updro' },
]

const Navbar = ({ projectHref = '/publicera', workspaceNav }: { projectHref?: string; workspaceNav?: React.ReactNode }) => {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { isAuthenticated, loading, profile, signOut, isOnTrial, trialLeadsLeft, user } = useAuth()
  const home = profile ? ROLE_HOME[profile.role] : '/logga-in'
  const profileLink = profile?.role === 'admin' ? '/admin/installningar' : home + '/profil'
  const profileLabel = profile?.role === 'admin' ? 'Inställningar' : 'Min profil'
  const accountLabel = profile?.role === 'admin' ? 'Administration' : 'Min arbetsyta'
  const initials = (profile?.full_name || 'U').trim().slice(0, 2).toUpperCase()
  const trial = profile?.role === 'supplier' && isOnTrial ? `${trialLeadsLeft} gratis ${trialLeadsLeft === 1 ? 'lead' : 'leads'} kvar` : null

  useEffect(() => {
    if (!mobileOpen) return
    const desktop = window.matchMedia('(min-width: 1024px)')
    const closeOnDesktop = () => { if (desktop.matches) setMobileOpen(false) }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [mobileOpen])

  return (
    <header className={`updro-site-nav sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur${workspaceNav ? ' updro-app-nav' : ''}`}>
      <div className="container flex min-h-16 items-center justify-between gap-2 py-2">
        <Logo />
        {workspaceNav || <nav className="hidden items-center gap-4 lg:flex" aria-label="Huvudnavigation">
          <NavLink to="/byraer" className="text-sm font-medium text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground">Hitta byrå</NavLink>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground">
                Kategorier <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" sideOffset={12} className="grid w-[min(32rem,calc(100vw-2rem))] grid-cols-2 gap-1 rounded-2xl p-3 shadow-lg">
              {CATEGORY_NAV_LINKS.map(link => (
                <DropdownMenuItem asChild key={link.href}>
                  <Link to={link.href} className="min-h-11 rounded-lg px-3 py-2.5 text-sm">{link.label}</Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {publicLinks.slice(1).map(link => (
            <NavLink to={link.to} key={link.to} className="text-sm font-medium text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground">{link.label}</NavLink>
          ))}
        </nav>}

        <div className="flex min-h-11 items-center gap-1 sm:gap-2">
          <div className="hidden lg:block"><ThemeToggle /></div>
          {!loading && (isAuthenticated ? (
            <>
              {user && <Suspense fallback={<span className="block h-11 w-11" aria-hidden="true" />}><NotificationBell key={user.id} /></Suspense>}
              {profile ? (
                <>
                  {!workspaceNav && <Button asChild size="sm" className="hidden min-h-11 rounded-full px-5 lg:inline-flex">
                    <Link to={home}>{accountLabel}</Link>
                  </Button>}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="hidden rounded-full lg:inline-flex" aria-label="Mitt konto">
                        <Avatar className="h-8 w-8"><AvatarFallback className="bg-secondary text-xs text-foreground">{initials}</AvatarFallback></Avatar>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="min-w-48">
                      {trial && <p className="border-b px-2 py-3 text-xs text-muted-foreground">{trial}</p>}
                      <DropdownMenuItem asChild><Link to={profileLink}>{profileLabel}</Link></DropdownMenuItem>
                      {profile.role === 'admin' && <DropdownMenuItem asChild><Link to="/admin/uppdrag">Sök uppdrag</Link></DropdownMenuItem>}
                      <DropdownMenuItem onClick={signOut}>Logga ut</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : <Button asChild variant="ghost"><Link to="/logga-in">Mitt konto</Link></Button>}
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="min-h-11"><Link to="/logga-in">Logga in</Link></Button>
              <Button asChild size="sm" className="hidden min-h-11 rounded-full px-5 lg:inline-flex"><Link to={projectHref}>Beskriv ditt projekt</Link></Button>
            </>
          ))}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-12 w-12 lg:hidden" aria-label="Öppna meny"><Menu aria-hidden="true" /></Button>
            </SheetTrigger>
            <SheetContent side="right" aria-describedby={undefined} className="w-[min(100%,24rem)] overflow-y-auto overscroll-contain pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
              <SheetTitle>Meny</SheetTitle>
              <nav className="mt-5 grid gap-1" aria-label="Mobilnavigation">
                {!loading && (
                  <Button asChild className="mb-2 min-h-12 rounded-full">
                    <SheetClose asChild>
                      <Link to={isAuthenticated ? home : projectHref}>{isAuthenticated ? (profile ? accountLabel : 'Mitt konto') : 'Beskriv ditt projekt'}</Link>
                    </SheetClose>
                  </Button>
                )}
                {isAuthenticated && profile && (
                  <>
                    <SheetClose asChild><Link className="flex min-h-11 items-center" to={profileLink}>{profileLabel}</Link></SheetClose>
                    {profile.role === 'admin' && <SheetClose asChild><Link className="flex min-h-11 items-center" to="/admin/uppdrag">Sök uppdrag</Link></SheetClose>}
                    {trial && <p className="py-2 text-sm text-muted-foreground">{trial}</p>}
                  </>
                )}
                {publicLinks.map(link => (
                  <SheetClose asChild key={link.to}>
                    <NavLink to={link.to} className="flex min-h-11 items-center text-base font-medium aria-[current=page]:underline">{link.label}</NavLink>
                  </SheetClose>
                ))}
                <details className="border-y border-border">
                  <summary className="cursor-pointer py-3 font-medium">Kategorier</summary>
                  <div className="grid pb-2 pl-3">
                    {CATEGORY_NAV_LINKS.map(link => (
                      <SheetClose asChild key={link.href}><Link to={link.href} className="flex min-h-11 items-center">{link.label}</Link></SheetClose>
                    ))}
                  </div>
                </details>
                <div className="flex min-h-12 items-center justify-between"><span>Tema</span><ThemeToggle /></div>
                {!loading && (isAuthenticated
                  ? <SheetClose asChild><Button variant="outline" onClick={signOut}>Logga ut</Button></SheetClose>
                  : <SheetClose asChild><Button variant="outline" asChild><Link to="/logga-in">Logga in</Link></Button></SheetClose>)}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}

export default Navbar
