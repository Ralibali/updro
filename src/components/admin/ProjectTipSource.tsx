import { useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { CLIENT_TIP_SOURCE, parseClientTipCode } from '@/lib/clientTip'

/** Names the agency that sent the buyer, so that admin can add its free lead. */
const ProjectTipSource = ({ projectId }: { projectId: string }) => {
  const [text, setText] = useState('')

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const { data, error } = await supabase.from('project_attribution').select('latest_touch').eq('project_id', projectId).maybeSingle()
      if (cancelled) return
      if (error) { setText('Kunde inte kontrollera om en byrå har tipsat kunden.'); return }
      const touch = data?.latest_touch as { source?: unknown; campaign?: unknown } | null | undefined
      if (touch?.source !== CLIENT_TIP_SOURCE || typeof touch.campaign !== 'string') { setText(''); return }
      const code = parseClientTipCode(touch.campaign)
      const supplier = code ? await supabase.from('supplier_profiles').select('id').eq('referral_code', code).maybeSingle() : null
      const profile = supplier?.data ? await supabase.from('profiles').select('company_name, email').eq('id', supplier.data.id).maybeSingle() : null
      if (cancelled) return
      setText(profile?.data
        ? `Kunden kom via ${profile.data.company_name || profile.data.email}. Godkänner du uppdraget ska byrån ha ett gratis lead. Lägg till det under Byråer.`
        : `Kunden kom via ett byråtips med okänd kod: ${touch.campaign}.`)
    }
    void load()
    return () => { cancelled = true }
  }, [projectId])

  return text ? <p className="rounded-lg border bg-background p-4 text-sm">{text}</p> : null
}

export default ProjectTipSource
