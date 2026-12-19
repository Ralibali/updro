import { useEffect } from 'react'
import { Link, useLocation } from '@/lib/router-compat'
import { HelpCircle, MoreHorizontal, type LucideIcon } from 'lucide-react'
import Navbar from '@/components/Navbar'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useNoindex } from '@/hooks/useNoindex'
import { cn } from '@/lib/utils'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

interface NavItem {
  label: string
  mobileLabel?: string
  href: string
  icon: LucideIcon
  badge?: number
}

interface DashboardLayoutProps {
  children: React.ReactNode
  title: string
  navItems: NavItem[]
  ctaButton?: { label: string; href: string } | undefined
}

const isActivePath = (pathname: string, href: string) => (
  pathname === href || pathname.startsWith(href + '/')
)

const DashboardLayout = ({ children, title, navItems, ctaButton }: DashboardLayoutProps) => {
  useNoindex()
  const { pathname } = useLocation()
  // A detail page belongs to its nearest parent in the navigation.
  const activeItem = navItems.filter(item => isActivePath(pathname, item.href))
    .sort((a, b) => b.href.length - a.href.length)[0]
  const primaryItems = navItems.slice(0, 4)
  const extraItems = navItems.slice(4)
  const extraActive = extraItems.some(item => item === activeItem)

  useEffect(() => {
    document.title = [activeItem?.label, title, 'Updro'].filter(Boolean).join(' | ')
  }, [activeItem?.label, title])

  return (
    <div className="updro-workspace min-h-screen flex flex-col">
      <Navbar workspaceNav={<nav aria-label={title} className="workspace-desktop-nav">
        {primaryItems.map(item => <Link key={item.href} to={item.href}
          aria-current={item === activeItem ? 'page' : undefined} className="workspace-nav-pill">
          {item.label}{!!item.badge && item.badge > 0 && <span className="ml-2">{item.badge}</span>}
        </Link>)}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="workspace-nav-pill" aria-label={'Fler sidor i ' + title}
              data-active={extraActive || undefined}>Mer <MoreHorizontal aria-hidden="true" className="h-4 w-4" /></button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="workspace-more-menu max-h-[75dvh] w-60 overflow-y-auto p-2">
            {extraItems.map(item => <DropdownMenuItem asChild key={item.href}>
              <Link to={item.href} aria-current={item === activeItem ? 'page' : undefined} className="min-h-11 gap-3">
                <item.icon className="h-4 w-4" aria-hidden="true" />{item.label}
              </Link>
            </DropdownMenuItem>)}
            {extraItems.length > 0 && <DropdownMenuSeparator />}
            <DropdownMenuItem asChild><Link to="/byraer" className="min-h-11">Byråkatalogen</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link to="/support" className="min-h-11"><HelpCircle className="mr-2 h-4 w-4" aria-hidden="true" />Hjälp och kontakt</Link></DropdownMenuItem>
            <DropdownMenuItem className="min-h-11" onClick={() => window.dispatchEvent(new Event('updro:open-cookie-settings'))}>Cookieinställningar</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {ctaButton && <Button asChild size="sm" className="workspace-pill workspace-pill--lime"><Link to={ctaButton.href}>{ctaButton.label}</Link></Button>}
      </nav>} />
      <div className="updro-workspace-body">
        <main className="updro-workspace-main">
          {children}
        </main>
      </div>

      <nav aria-label={title + ', mobilmeny'} className="workspace-mobile-nav fixed inset-x-0 bottom-[var(--cookie-banner-height,0px)] z-40 grid grid-flow-col auto-cols-fr gap-0.5 border-t bg-card px-1 pt-1.5 pb-[calc(.375rem+env(safe-area-inset-bottom))] lg:hidden">
        {primaryItems.map(item => (
          <Link key={item.href} to={item.href}
            aria-current={item === activeItem ? 'page' : undefined}
            className="relative flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg text-xs text-muted-foreground aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-semibold aria-[current=page]:text-sidebar-accent-foreground"
          >
            <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{item.mobileLabel || item.label}</span>
            {!!item.badge && item.badge > 0 && <span className="absolute right-1 top-0 rounded-full bg-primary px-1 text-xs text-primary-foreground">{item.badge}</span>}
          </Link>
        ))}

        <Sheet key={pathname}>
          <SheetTrigger asChild>
            <button type="button" className={cn('flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg text-xs', extraActive ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground' : 'text-muted-foreground')}>
              <MoreHorizontal className="h-5 w-5" aria-hidden="true" /> Mer
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-2xl pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription className="sr-only">Fler sidor och inställningar</SheetDescription>
            <nav aria-label="Fler sidor" className="mt-4 grid gap-x-3 sm:grid-cols-2">
              {extraItems.map(item => (
                <SheetClose asChild key={item.href}>
                  <Link to={item.href} aria-current={item === activeItem ? 'page' : undefined}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium hover:bg-muted aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground">
                    <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />{item.label}
                    {!!item.badge && item.badge > 0 && <span className="ml-auto text-xs">{item.badge}</span>}
                  </Link>
                </SheetClose>
              ))}
            </nav>
            <div className="mt-3 grid gap-1 border-t pt-3">
              {ctaButton && <SheetClose asChild><Link to={ctaButton.href} className="flex min-h-11 items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">{ctaButton.label}</Link></SheetClose>}
              <SheetClose asChild><Link to="/support" className="flex min-h-11 items-center px-3 text-sm">Hjälp och kontakt</Link></SheetClose>
              <SheetClose asChild><button type="button" className="min-h-11 px-3 text-left text-sm" onClick={() => window.dispatchEvent(new Event('updro:open-cookie-settings'))}>Cookieinställningar</button></SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </div>
  )
}

export default DashboardLayout
