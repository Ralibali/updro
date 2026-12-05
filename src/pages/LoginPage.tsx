import { privatePageMeta } from '@/lib/privateSeo'
import ResendConfirmation from '@/components/ResendConfirmation'
import { loginErrorMessage } from '@/lib/authMessages'
import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import Navbar from '@/components/Navbar'
import AccountLoadState from '@/components/AccountLoadState'
import Footer from '@/components/Footer'
import { toast } from 'sonner'
import { Mail, Lock } from 'lucide-react'
import { setSEOMeta } from '@/lib/seoHelpers'
import { postLoginPath } from '@/lib/authRedirect'

const LoginPage = () => {
  const { signIn, profile, loading: accountLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState(searchParams.get('email') || '')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const submitting = useRef(false)
  const [loginError, setLoginError] = useState('')

  useEffect(() => {
    setSEOMeta(privatePageMeta('/logga-in'))
  }, [])

  // Read once: replaceState below drops the query string from the address bar.
  const [nextPath] = useState(() => searchParams.get('next'))

  useEffect(() => {
    if (searchParams.get('confirmed') === 'true') {
      toast.success('E-postadressen är bekräftad. Logga in för att fortsätta.')
      window.history.replaceState({}, '', nextPath ? `/logga-in?next=${encodeURIComponent(nextPath)}` : '/logga-in')
    }
  }, [searchParams, nextPath])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (submitting.current) return
    submitting.current = true
    setLoading(true)
    setLoginError('')
    try {
      const { error } = await signIn(email.trim().toLowerCase(), password)
      if (error) setLoginError(loginErrorMessage(error))
      else toast.success('Inloggad!')
    } catch {
      setLoginError('Inloggningstjänsten kunde inte nås. Kontrollera anslutningen och försök igen.')
    } finally {
      submitting.current = false
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!accountLoading && profile) navigate(postLoginPath(profile.role, nextPath), { replace: true })
  }, [accountLoading, profile, navigate, nextPath])

  return (
    <div className="updro-content-page min-h-screen flex flex-col">
      <Navbar />
      <main className="updro-auth-main">
        {accountLoading || isAuthenticated ? <AccountLoadState /> : <div className="updro-auth-layout">
          <aside className="updro-auth-aside">
            <h2>Din arbetsyta på Updro.</h2>
            <p>Här kan du följa uppdrag, jämföra offerter och fortsätta samtalet med din kontakt.</p>
          </aside>
          <div className="updro-auth-panel">
            <div className="mb-8">
              <h1 className="font-display text-3xl font-bold">Logga in</h1>
              <p className="text-muted-foreground mt-2">
                Använd e-postadressen som hör till ditt konto.
              </p>
            </div>

            {searchParams.get('check_email') === 'true' && <p role="status" className="mb-5 rounded-xl border bg-muted/30 p-4 text-sm">Konto skapat. Öppna mejlet från Updro och bekräfta din e-postadress. Kontrollera även skräpposten.</p>}
            <div className="bg-card">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="email">E-post</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="pl-10 rounded-xl"
                      placeholder="din@email.se"
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="password">Lösenord</Label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="pl-10 rounded-xl"
                      placeholder="••••••••"
                      autoComplete="current-password"
                      required
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full py-5"
                >
                  {loading ? 'Loggar in...' : 'Logga in'}
                </Button>
                {loginError && <p role="alert" className="text-sm text-destructive">{loginError}</p>}
              </form>
              <ResendConfirmation email={email} />

              <div className="mt-4 text-center text-sm">
                <Link
                  to="/aterstall-losenord"
                  className="text-primary hover:underline"
                >
                  Glömt lösenord?
                </Link>
              </div>
            </div>

            <p className="text-center text-sm text-muted-foreground mt-6">
              Inget konto?{' '}
              <Link
                to="/registrera"
                className="text-primary hover:underline font-medium"
              >
                Registrera dig
              </Link>
            </p>
          </div>
        </div>}
      </main>
      <Footer />
    </div>
  )
}

export default LoginPage
