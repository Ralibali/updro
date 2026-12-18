import { CATEGORIES, categoryLabel, PUBLIC_IMAGE_MAX_BYTES, PUBLIC_IMAGE_TYPES } from '@/lib/constants'
import { useState, useRef } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/integrations/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Camera, Loader2 } from 'lucide-react'

const ProfilePage = () => {
  const { user, profile, supplierProfile, isBuyer, refreshProfile } = useAuth()
  const [loading, setLoading] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState({
    full_name: profile?.full_name || '',
    company_name: profile?.company_name || '',
    city: profile?.city || '',
    phone: profile?.phone || '',
    bio: supplierProfile?.bio || '',
    categories: supplierProfile?.categories || [] as string[],
    website_url: supplierProfile?.website_url || '',
    contact_name: supplierProfile?.contact_name || '',
    contact_email: supplierProfile?.contact_email || '',
    contact_phone: supplierProfile?.contact_phone || '',
    org_number: supplierProfile?.org_number || '',
  })
  const [logoPreview, setLogoPreview] = useState<string | null>(supplierProfile?.logo_url || null)

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return

    if (!(PUBLIC_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      toast.error('Välj en JPG-, PNG-, WebP-, GIF- eller AVIF-bild.')
      return
    }
    if (file.size > PUBLIC_IMAGE_MAX_BYTES) {
      toast.error('Bilden får vara max 5 MB.')
      return
    }

    setUploadingLogo(true)
    const ext = file.name.split('.').pop()
    const filePath = `${user.id}/logo.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('logos')
      .upload(filePath, file, { upsert: true })

    if (uploadError) {
      toast.error('Kunde inte ladda upp logotypen.')
      setUploadingLogo(false)
      return
    }

    const { data: urlData } = supabase.storage.from('logos').getPublicUrl(filePath)
    const publicUrl = urlData.publicUrl + '?t=' + Date.now()

    await supabase.from('supplier_profiles').update({ logo_url: publicUrl }).eq('id', user.id)
    setLogoPreview(publicUrl)
    await refreshProfile()
    setUploadingLogo(false)
    toast.success('Logotyp uppladdad!')
  }

  const handleSave = async () => {
    if (!user || loading) return
    if (!isBuyer && supplierProfile && form.categories.length === 0) {
      toast.error('Välj minst en kategori.')
      return
    }
    setLoading(true)
    try {
      const { error: profileError } = await supabase.from('profiles').update({
        full_name: form.full_name,
        company_name: form.company_name,
        city: form.city,
        phone: form.phone,
      }).eq('id', user.id)
      if (profileError) throw profileError

      if (!isBuyer && supplierProfile) {
        const { error: supplierError } = await supabase.from('supplier_profiles').update({
          bio: form.bio,
          categories: form.categories,
          website_url: form.website_url,
          contact_name: form.contact_name || null,
          contact_email: form.contact_email || null,
          contact_phone: form.contact_phone || null,
          org_number: form.org_number || null,
        }).eq('id', user.id)
        if (supplierError) throw supplierError
      }
      await refreshProfile()
      toast.success('Profil uppdaterad!')
    } catch {
      toast.error('Alla profiluppgifter kunde inte sparas. Kontrollera anslutningen och försök igen.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="workspace-page workspace-profile-form">
      <header className="workspace-header"><h1 className="workspace-title">{isBuyer ? 'Min profil' : 'Byråprofil'}</h1></header>
      <form className="space-y-6" onSubmit={event => { event.preventDefault(); void handleSave() }}>
        <div className={isBuyer ? 'max-w-2xl' : 'workspace-grid-2'}>
          <div className="space-y-6">
            <section className="workspace-card workspace-card--white">
              <h2 className="workspace-subheading">{isBuyer ? 'Dina uppgifter' : 'Konto och företag'}</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <div><Label htmlFor="profile-name">Namn</Label><Input id="profile-name" autoComplete="name" value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} className="mt-2" /></div>
                <div><Label htmlFor="profile-company">Företagsnamn</Label><Input id="profile-company" autoComplete="organization" value={form.company_name} onChange={e => setForm(p => ({ ...p, company_name: e.target.value }))} className="mt-2" /></div>
                <div><Label htmlFor="profile-city">Stad</Label><Input id="profile-city" autoComplete="address-level2" value={form.city} onChange={e => setForm(p => ({ ...p, city: e.target.value }))} className="mt-2" /></div>
                <div><Label htmlFor="profile-phone">Telefon</Label><Input id="profile-phone" type="tel" autoComplete="tel" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} className="mt-2" /></div>
              </div>
            </section>
            {!isBuyer && <section className="workspace-card workspace-card--white space-y-6">
              <h2 className="workspace-subheading">Presentation</h2>
              <div className="flex items-center gap-4">
                <button type="button" onClick={() => fileRef.current?.click()} aria-label="Ladda upp logotyp" disabled={uploadingLogo}
                  className="relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-dashed border-input bg-muted hover:bg-secondary">
                  {uploadingLogo ? <Loader2 className="h-6 w-6 animate-spin" /> : logoPreview
                    ? <img src={logoPreview} alt="" className="h-full w-full object-contain" />
                    : <Camera className="h-6 w-6 text-muted-foreground" />}
                </button>
                <div><p className="text-sm font-semibold">Byråns logotyp</p><p className="workspace-project-meta mt-1">PNG eller JPG, max 5 MB</p></div>
                <input ref={fileRef} type="file" accept={PUBLIC_IMAGE_TYPES.join(',')} className="hidden" onChange={handleLogoUpload} />
              </div>
              <div>
                <Label htmlFor="profile-bio">Beskrivning av företaget</Label>
                <Textarea id="profile-bio" value={form.bio} onChange={e => setForm(p => ({ ...p, bio: e.target.value }))}
                  className="mt-2 min-h-[150px]" placeholder="Berätta om byråns tjänster och erfarenhet." maxLength={2000} aria-describedby="profile-bio-count" />
                <p id="profile-bio-count" className="mt-1 text-right text-xs text-muted-foreground">{form.bio.length} / 2 000</p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div><Label htmlFor="profile-website">Hemsida</Label><Input id="profile-website" value={form.website_url} onChange={e => setForm(p => ({ ...p, website_url: e.target.value }))} className="mt-2" placeholder="https://" /></div>
                <div><Label htmlFor="profile-org">Organisationsnummer</Label><Input id="profile-org" value={form.org_number} onChange={e => setForm(p => ({ ...p, org_number: e.target.value }))} className="mt-2" placeholder="XXXXXX-XXXX" /></div>
              </div>
            </section>}
          </div>
          {!isBuyer && <div className="space-y-6">
            <section className="workspace-card">
              <fieldset>
                <legend className="workspace-subheading">Tjänstekategorier</legend>
                <p className="workspace-project-meta mb-4">Välj minst en tjänst för att matchas med relevanta uppdrag.</p>
                <div className="workspace-filter-pills">
                  {CATEGORIES.map(category => <Button key={category} type="button" className="workspace-filter-chip" aria-pressed={form.categories.includes(category)}
                    onClick={() => setForm(previous => ({ ...previous, categories: previous.categories.includes(category) ? previous.categories.filter(value => value !== category) : [...previous.categories, category] }))}>
                    {categoryLabel(category)}
                  </Button>)}
                </div>
              </fieldset>
            </section>
            <section className="workspace-card workspace-card--white">
              <h2 className="workspace-subheading">Kontakt för beställare</h2>
              <div className="space-y-5">
                <div><Label htmlFor="profile-contact-name">Kontaktpersonens namn</Label><Input id="profile-contact-name" value={form.contact_name} onChange={e => setForm(p => ({ ...p, contact_name: e.target.value }))} className="mt-2" /></div>
                <div><Label htmlFor="profile-contact-email">Kontakt e-post</Label><Input id="profile-contact-email" type="email" value={form.contact_email} onChange={e => setForm(p => ({ ...p, contact_email: e.target.value }))} className="mt-2" /></div>
                <div><Label htmlFor="profile-contact-phone">Kontakt telefon</Label><Input id="profile-contact-phone" type="tel" value={form.contact_phone} onChange={e => setForm(p => ({ ...p, contact_phone: e.target.value }))} className="mt-2" /></div>
              </div>
            </section>
          </div>}
        </div>
        <Button type="submit" disabled={loading || uploadingLogo} className="workspace-pill workspace-pill--lime w-full sm:w-auto">
          {loading ? 'Sparar…' : 'Spara ändringar'}
        </Button>
      </form>
    </div>
  )
}

export default ProfilePage
