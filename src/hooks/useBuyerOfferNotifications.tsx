import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@/lib/router-compat'
import { toast } from 'sonner'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/hooks/useAuth'

/**
 * Subscribes to new offers on projects owned by the current buyer and shows
 * a realtime toast when a supplier submits a bid. Fires once per session.
 */
export const useBuyerOfferNotifications = () => {
  const { user } = useAuth()
  const navigate = useNavigate()

  const queryClient = useQueryClient()
  const buyerId = user?.id
  useEffect(() => {
    if (!buyerId) return
    let active = true

    const channel = supabase
      .channel(`buyer-offers-${buyerId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'offers' },
        async (payload) => {
          const offer = payload.new as { id: string; project_id: string; supplier_id: string; title?: string }
          const { data: proj } = await supabase.from('projects').select('title')
            .eq('id', offer.project_id).eq('buyer_id', buyerId).maybeSingle()
          if (!active || !proj) return
          void queryClient.invalidateQueries({ queryKey: ['buyer-projects', buyerId] })
          const { data: supplier } = await supabase
            .from('profiles')
            .select('company_name, full_name')
            .eq('id', offer.supplier_id)
            .single()

          if (!active) return
          const agencyName = supplier?.company_name || supplier?.full_name || 'En byrå'
          toast.success('Ny offert! 🎉', {
            description: `${agencyName} har lämnat en offert på "${proj?.title || 'ditt uppdrag'}".`,
            action: {
              label: 'Visa',
              onClick: () => navigate(`/dashboard/buyer/uppdrag/${offer.project_id}#offerter`),
            },
            duration: 8000,
          })
        }
      )
      .subscribe()

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [buyerId, navigate, queryClient])
}
