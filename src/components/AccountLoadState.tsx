import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'

export default function AccountLoadState() {
  const { loading, profile, refreshProfile, signOut } = useAuth()

  return (
    <section className="mx-auto w-full max-w-md px-6 py-16 text-center" aria-live="polite">
      {loading || profile ? (
        <p role="status" className="text-muted-foreground">Hämtar ditt konto…</p>
      ) : (
        <>
          <h1 className="mb-5 font-display text-2xl font-semibold">Kunde inte hämta ditt konto</h1>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={refreshProfile}>Försök igen</Button>
            <Button variant="outline" onClick={signOut}>Logga ut</Button>
          </div>
        </>
      )}
    </section>
  )
}
