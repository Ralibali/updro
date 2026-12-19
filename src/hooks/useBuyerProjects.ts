import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/integrations/supabase/client'
import type { BuyerProject } from '@/lib/buyerProjects'

export function useBuyerProjects(buyerId: string | undefined) {
  return useQuery({
    queryKey: ['buyer-projects', buyerId],
    enabled: !!buyerId,
    queryFn: async ({ signal }) => {
      const projects: BuyerProject[] = []
      const pageSize = 200
      let afterId = ''
      while (true) {
        let query = supabase.from('projects')
          .select('id, title, category, budget_range, city, status, created_at, view_count, offers(status, created_at)')
          .eq('buyer_id', buyerId!).order('id').limit(pageSize)
        if (afterId) query = query.gt('id', afterId)
        const { data, error } = await query.abortSignal(signal)
        if (error) throw error
        projects.push(...data)
        if (data.length < pageSize) break
        afterId = data[data.length - 1]!.id
      }
      return projects.sort((a, b) => (Date.parse(b.created_at || '') || 0) - (Date.parse(a.created_at || '') || 0))
    },
  })
}
