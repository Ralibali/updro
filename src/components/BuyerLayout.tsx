import { Suspense } from 'react'
import { useLocation } from '@/lib/router-compat'
import ChatDraftsOutlet from '@/components/ChatDraftsOutlet'
import DashboardLayout from '@/components/DashboardLayout'
import { Home, ClipboardList, MessageCircle, UserCircle } from 'lucide-react'
import { useBuyerOfferNotifications } from '@/hooks/useBuyerOfferNotifications'

const navItems = [
  { label: 'Översikt', href: '/dashboard/buyer', icon: Home },
  { label: 'Mina uppdrag', mobileLabel: 'Uppdrag', href: '/dashboard/buyer/uppdrag', icon: ClipboardList },
  { label: 'Meddelanden', mobileLabel: 'Chatt', href: '/dashboard/buyer/chatt', icon: MessageCircle },
  { label: 'Min profil', mobileLabel: 'Profil', href: '/dashboard/buyer/profil', icon: UserCircle },
]

const BuyerLayout = () => {
  useBuyerOfferNotifications()
  const path = useLocation().pathname.replace(/\/$/, '')
  const pageHasCreateAction = path === '/dashboard/buyer' || path === '/dashboard/buyer/uppdrag'
  return (
    <DashboardLayout title="Beställarkontot" navItems={navItems} ctaButton={pageHasCreateAction ? undefined : { label: 'Nytt uppdrag', href: '/publicera' }}>
      <Suspense fallback={<p role="status" className="p-4 text-muted-foreground">Laddar sidan…</p>}>
        <ChatDraftsOutlet />
      </Suspense>
    </DashboardLayout>
  )
}

export default BuyerLayout
