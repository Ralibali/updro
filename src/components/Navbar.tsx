import { useEffect, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Link } from 'react-router-dom'
import { Menu, X, Sparkles, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Logo from '@/components/Logo'
import { useAuth } from '@/hooks/useAuth'
import NotificationBell from '@/components/NotificationBell'
import ThemeToggle from '@/components/ThemeToggle'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { CATEGORY_NAV_LINKS } from '@/lib/categoryNavLinks'

const categoryLinks = CATEGORY_NAV_LINKS

const Navbar = ({ projectHref = '/publicera' }: { projectHref?: string }) => {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { isAuthenticated, profile, isBuyer, isSupplier, isAdmin, signOut, isOnTrial, trialLeadsLeft } = useAuth()

  const dashboardLink = isAdmin ? '/admin' : isSupplier ? '/dashboard/supplier' : '/dashboard/buyer'
  const initials = (profile?.full_name || 'U').slice(0, 2).toUpperCase()

  useEffect(() => {
    if (!mobileOpen) return
    const desktop = window.matchMedia('(min-width: 1024px)')
    const closeOnDesktop = () => { if (desktop.matches) setMobileOpen(false) }
    closeOnDesktop()
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [mobileOpen])

  const closeMobile = () => setMobileOpen(false)

  return (
    <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
      <header className="updro-site-nav sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
        <div className="container flex min-h-16 items-center justify-between gap-3 py-2">
          <Logo />

          <nav className="hidden lg:flex items-center gap-4" aria-label="Huvudnavigation">
            <Link to="/byraer" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Hitta byrå
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className="flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground">
                  Kategorier <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="center" sideOffset={12} className="grid w-[min(32rem,calc(100vw-2rem))] grid-cols-2 gap-1 rounded-2xl p-3 shadow-lg">
                {categoryLinks.map(link => (
                  <DropdownMenuItem asChild key={link.href}>
                    <Link to={link.href} className="min-h-11 rounded-lg px-3 py-2.5 text-sm">{link.label}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Link to="/for-byraer" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              För byråer
            </Link>

            <Link to="/om-oss" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Om Updro
            </Link>
          </nav>

          <div className="hidden lg:flex items-center gap-2">
            <ThemeToggle />
            {isAuthenticated ? (
              <>
                {isSupplier && isOnTrial && (
                  <span className="text-xs font-semibold bg-primary/10 text-primary rounded-full px-3 py-1 flex items-center gap-1">
                    <Sparkles className="h-3 w-3" /> Provperiod: {trialLeadsLeft} upplåsningar
                  </span>
                )}
                <NotificationBell />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="rounded-full min-h-11 min-w-11" aria-label="Mitt konto">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="text-xs bg-primary/10 text-primary">{initials}</AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    {isAdmin && <DropdownMenuItem asChild><Link to="/admin">Admin</Link></DropdownMenuItem>}
                    {isAdmin && <DropdownMenuItem asChild><Link to="/admin/uppdrag">Sök uppdrag</Link></DropdownMenuItem>}
                    {!isAdmin && <DropdownMenuItem asChild><Link to={dashboardLink}>Min arbetsyta</Link></DropdownMenuItem>}
                    <DropdownMenuItem asChild><Link to={isAdmin ? '/admin/installningar' : isBuyer ? '/dashboard/buyer/profil' : '/dashboard/supplier/profil'}>Min profil</Link></DropdownMenuItem>
                    <DropdownMenuItem onClick={signOut} className="text-destructive">Logga ut</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="min-h-11"><Link to="/logga-in">Logga in</Link></Button>
                <Button asChild size="sm" className="min-h-11 bg-blue-700 hover:bg-blue-800 text-white rounded-xl px-5 shadow-brand">
                  <Link to={projectHref}>Beskriv ditt projekt</Link>
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 lg:hidden">
            <Button asChild variant="ghost" size="sm" className="min-h-11">
              <Link to={isAuthenticated ? dashboardLink : '/logga-in'}>{isAuthenticated ? 'Min arbetsyta' : 'Logga in'}</Link>
            </Button>
            <Dialog.Trigger asChild>
              <button type="button" aria-label="Öppna meny" className="flex h-12 w-12 items-center justify-center rounded-xl hover:bg-muted">
                <Menu className="h-6 w-6" aria-hidden="true" />
              </button>
            </Dialog.Trigger>
          </div>
        </div>
      </header>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[9998] bg-background" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[9999] flex flex-col bg-background text-foreground">
          <div className="border-b">
            <div className="container flex min-h-16 items-center justify-between">
              <Dialog.Title className="font-display text-xl font-semibold">Meny</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" aria-label="Stäng meny" className="flex h-12 w-12 items-center justify-center rounded-xl hover:bg-muted">
                  <X className="h-6 w-6" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>
          </div>
          <nav aria-label="Mobilnavigation" className="overflow-y-auto overscroll-contain pb-[calc(2rem+env(safe-area-inset-bottom))]">
            <div className="container">
              <div className="grid gap-2 border-b py-4">
                {isAuthenticated ? (
                  <Button asChild className="min-h-12 rounded-xl">
                    <Link to={dashboardLink} onClick={closeMobile}>Min arbetsyta</Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild className="min-h-12 rounded-xl bg-blue-700 text-white hover:bg-blue-800">
                      <Link to={projectHref} onClick={closeMobile}>Beskriv ditt projekt</Link>
                    </Button>
                    <Button asChild variant="outline" className="min-h-12 rounded-xl">
                      <Link to="/logga-in" onClick={closeMobile}>Logga in</Link>
                    </Button>
                  </>
                )}
              </div>
              <div className="grid gap-1 py-3">
                <Link to="/byraer" className="flex min-h-12 items-center rounded-lg px-2 font-medium hover:bg-muted" onClick={closeMobile}>Hitta byrå</Link>
                <details className="group">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded-lg px-2 font-medium hover:bg-muted [&::-webkit-details-marker]:hidden">
                    Kategorier <ChevronDown className="h-4 w-4 group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="ml-2 grid border-l pl-3 sm:grid-cols-2">
                    {categoryLinks.map(link => (
                      <Link key={link.href} to={link.href} onClick={closeMobile} className="flex min-h-11 items-center rounded-lg px-2 text-sm hover:bg-muted">
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </details>
                <Link to="/for-byraer" className="flex min-h-12 items-center rounded-lg px-2 font-medium hover:bg-muted" onClick={closeMobile}>För byråer</Link>
                <Link to="/om-oss" className="flex min-h-12 items-center rounded-lg px-2 font-medium hover:bg-muted" onClick={closeMobile}>Om Updro</Link>
              </div>
              <div className="border-t py-3">
                <div className="flex min-h-12 items-center justify-between pl-2 text-sm text-muted-foreground">
                  Tema <ThemeToggle />
                </div>
                {isAuthenticated && <Button variant="ghost" className="min-h-12 text-destructive" onClick={() => { void signOut(); closeMobile() }}>Logga ut</Button>}
              </div>
            </div>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default Navbar
