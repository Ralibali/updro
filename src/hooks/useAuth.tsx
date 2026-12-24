import { useState, useEffect, useCallback, createContext, useContext, useRef, ReactNode } from 'react'
import { supabase } from '@/integrations/supabase/client'
import type { User, Session } from '@supabase/supabase-js'
import type { Profile, SupplierProfile, UserRole } from '@/types'
import { toast } from 'sonner'
import { readBrowserStorage, removeBrowserStorage } from '@/lib/browserStorage'

interface AuthContextType {
  user: User | null
  session: Session | null
  profile: Profile | null
  supplierProfile: SupplierProfile | null
  loading: boolean
  isAuthenticated: boolean
  isBuyer: boolean
  isSupplier: boolean
  isAdmin: boolean
  isOnTrial: boolean
  trialLeadsLeft: number
  trialDaysLeft: number
  trialExpired: boolean
  hasActiveSubscription: boolean
  canUnlockLeads: boolean
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>
  signUp: (data: SignUpData) => Promise<SignUpResult>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

interface SignUpData {
  email: string
  password: string
  role: UserRole
  full_name: string
  company_name?: string | undefined
  city?: string | undefined
  phone?: string | undefined
  categories?: string[] | undefined
  org_number?: string | undefined
  campaign_code?: string | undefined
  referral_code?: string | undefined
}

export interface SignUpCampaign {
  code: string
  trialDays: number
  leadCredits: number
}

interface SignUpResult {
  error: Error | null
  /** Satt när en giltig kampanjkod aktiverade utökade villkor. */
  campaign?: SignUpCampaign | null
  /** Sann när en kampanjkod skickades men var ogiltig eller förbrukad. */
  campaignInvalid?: boolean
  /** Sann när registreringen kopplades till en värvande byrå. */
  referralApplied?: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [supplierProfile, setSupplierProfile] = useState<SupplierProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const user = session?.user ?? null
  const activeUserId = useRef<string | null>(null)
  const profileRequest = useRef(0)
  const pendingProjectInFlight = useRef(false)

  const claimGuestProjects = useCallback(async () => {
    try {
      const { error } = await (supabase as any).rpc('claim_guest_projects')
      if (error && import.meta.env.DEV) console.warn('Guest projects could not be claimed', error)
    } catch (error) {
      // Claiming an earlier guest lead is retried on the next profile refresh;
      // a transport failure here must not erase a successfully loaded account.
      if (import.meta.env.DEV) console.warn('Guest projects could not be claimed', error)
    }
  }, [])

  const createPendingProject = useCallback(async (userId: string) => {
    if (pendingProjectInFlight.current) return
    const raw = readBrowserStorage('localStorage', 'pending_project')
    if (!raw) return

    pendingProjectInFlight.current = true
    try {
      let pending
      try {
        pending = JSON.parse(raw)
      } catch {
        removeBrowserStorage('localStorage', 'pending_project')
        return
      }
      if (!pending?.title || !pending?.description || !pending?.category) {
        removeBrowserStorage('localStorage', 'pending_project')
        return
      }

      const { error } = await supabase.from('projects').insert({
        buyer_id: userId,
        title: String(pending.title).trim().slice(0, 100),
        description: String(pending.description).trim().slice(0, 5000),
        category: pending.category,
        budget_range: pending.budget_range,
        start_time: pending.start_time,
        is_company: pending.is_company ?? true,
        status: 'pending',
      })

      if (error) {
        console.error('Pending project could not be created', error)
        toast.error('Kontot är klart, men uppdraget kunde inte sparas ännu. Det ligger kvar och försöks igen nästa gång du loggar in.')
        return
      }

      removeBrowserStorage('localStorage', 'pending_project')
      toast.success('Ditt uppdrag har skickats in för granskning! ✅')
    } catch (error) {
      // Transport failures are not invalid drafts. Retain the brief so a retry
      // after reconnecting can save it instead of silently losing the work.
      console.error('Pending project could not be created', error)
      toast.error('Kontot är klart, men uppdraget kunde inte sparas ännu. Det ligger kvar och försöks igen nästa gång du loggar in.')
    } finally {
      pendingProjectInFlight.current = false
    }
  }, [])

  const fetchProfile = useCallback(async (userId: string) => {
    if (activeUserId.current !== userId) return
    const request = ++profileRequest.current
    const isCurrent = () => profileRequest.current === request && activeUserId.current === userId
    try {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single()
      if (!isCurrent()) return
      if (error || !data) throw error ?? new Error('Profile missing')
      const nextProfile = data as unknown as Profile
      setProfile(nextProfile)

      if (nextProfile.role === 'supplier') {
        const { data: supplier, error: supplierError } = await supabase
          .from('supplier_profiles').select('*').eq('id', userId).single()
        if (!isCurrent()) return
        if (supplierError && import.meta.env.DEV) console.warn('Supplier profile could not be loaded', supplierError)
        setSupplierProfile(supplier ? supplier as unknown as SupplierProfile : null)
      } else {
        setSupplierProfile(null)
      }
      if (nextProfile.role === 'buyer') {
        await claimGuestProjects()
        if (isCurrent()) await createPendingProject(userId)
      }
    } catch (error) {
      if (!isCurrent()) return
      setProfile(null)
      setSupplierProfile(null)
      if (import.meta.env.DEV) console.warn('Profile could not be loaded', error)
    } finally {
      if (isCurrent()) setLoading(false)
    }
  }, [claimGuestProjects, createPendingProject])

  // Depends on whether a profile is loaded, not on the profile object: a refresh
  // stores a new object, and effects that call this function would run forever.
  const userId = user?.id ?? null
  const hasProfile = profile !== null
  const refreshProfile = useCallback(async () => {
    if (!userId || userId !== activeUserId.current) return
    if (!hasProfile) setLoading(true)
    await fetchProfile(userId)
  }, [userId, hasProfile, fetchProfile])

  useEffect(() => {
    let mounted = true
    let receivedEvent = false
    // The subscription also provides INITIAL_SESSION for an existing login.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted || (event === 'INITIAL_SESSION' && receivedEvent)) return
      receivedEvent = true
      const nextUserId = nextSession?.user.id ?? null
      const changed = activeUserId.current !== nextUserId
      setSession(nextSession)

      if (changed) {
        activeUserId.current = nextUserId
        profileRequest.current++
        setProfile(null)
        setSupplierProfile(null)
      }
      if (!nextUserId) {
        setLoading(false)
        return
      }
      if (changed) setLoading(true)
      if (changed || event === 'USER_UPDATED') void fetchProfile(nextUserId)
    })

    return () => {
      mounted = false
      activeUserId.current = null
      subscription.unsubscribe()
    }
  }, [fetchProfile])

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error as Error | null }
  }

  const signUp = async (data: SignUpData) => {
    const { data: result, error } = await supabase.functions.invoke<{
      error?: string
      userId?: string
      session?: Session | null
      campaign?: SignUpCampaign | null
      campaignInvalid?: boolean
      referralApplied?: boolean
    }>('create-account', { body: data })

    if (error || result?.error) {
      // functions.invoke kastar ett generiskt fel vid non-2xx – läs ut serverns
      // faktiska felmeddelande ur svarskroppen så användaren ser vad som är fel.
      let message = result?.error || ''
      const response = (error as any)?.context as Response | undefined
      if (!message && response && typeof response.json === 'function') {
        try {
          const body = await response.clone().json()
          if (body?.error) message = String(body.error)
        } catch {
          // ignorera – faller tillbaka på generiskt meddelande
        }
      }
      return { error: new Error(message || error?.message || 'Något gick fel vid registrering.') }
    }


    if (result?.session) {
      const { error: sessionError } = await supabase.auth.setSession(result.session)
      if (sessionError) return { error: sessionError }
    }

    return {
      error: null,
      campaign: result?.campaign ?? null,
      campaignInvalid: result?.campaignInvalid ?? false,
      referralApplied: result?.referralApplied ?? false,
    }
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) toast.error('Utloggningen misslyckades. Försök igen.')
  }

  const isOnTrial = supplierProfile?.plan === 'trial' &&
    !!supplierProfile.trial_ends_at &&
    new Date(supplierProfile.trial_ends_at) > new Date() &&
    (supplierProfile.lead_credits ?? 0) > 0

  const trialLeadsLeft = supplierProfile?.lead_credits ?? 0

  const trialDaysLeft = supplierProfile?.trial_ends_at
    ? Math.max(0, Math.ceil((new Date(supplierProfile.trial_ends_at).getTime() - Date.now()) / 86400000))
    : 0

  const trialExpired = supplierProfile?.plan === 'trial' && !isOnTrial
  const hasActiveSubscription = supplierProfile?.plan === 'monthly'
  const canUnlockLeads = hasActiveSubscription || (supplierProfile?.lead_credits ?? 0) > 0

  const value: AuthContextType = {
    user,
    session,
    profile,
    supplierProfile,
    loading,
    isAuthenticated: !!user,
    isBuyer: profile?.role === 'buyer',
    isSupplier: profile?.role === 'supplier',
    isAdmin: profile?.role === 'admin',
    isOnTrial,
    trialLeadsLeft,
    trialDaysLeft,
    trialExpired,
    hasActiveSubscription,
    canUnlockLeads,
    signIn,
    signUp,
    signOut,
    refreshProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// Hook co-located with AuthProvider so both share the same AuthContext instance.
// Splitting them would either duplicate the context or add a third file for no
// runtime benefit. Fast Refresh warning is safe here.
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
