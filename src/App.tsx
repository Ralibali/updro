import RouteSeoGuard from './components/RouteSeoGuard'
import { lazy, Suspense } from "react";
import { MotionConfig } from "framer-motion";
import { usePageTracking } from "@/hooks/usePageTracking";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import AccountQueryProvider from "@/components/AccountQueryProvider";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "next-themes";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardRedirect from "@/components/DashboardRedirect";
import CookieConsent from "@/components/CookieConsent";
import SkipToContent from "@/components/SkipToContent";
import { COMPARISON_SLUGS } from "./lib/seoComparisonSlugs";
import { canonicalPagePath } from "./lib/seoRedirects";

import Index from "./pages/Index";

const AdminToaster = lazy(() => import("@/components/ui/toaster").then(module => ({ default: module.Toaster })));
function AdminToastNotifications() {
  const { pathname } = useLocation();
  return /^\/admin(?:\/|$)/i.test(pathname)
    ? <Suspense fallback={null}><AdminToaster /></Suspense>
    : null;
}

const AiVisibilityPage = lazy(() => import("./pages/AiVisibilityPage"));
const LocalVisibilityPage = lazy(() => import("./pages/LocalVisibilityPage"));
const SupportPage = lazy(() => import("./pages/SupportPage"));
const ConfirmEmailPage = lazy(() => import("./pages/ConfirmEmailPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const RegisterSupplierPage = lazy(() => import("./pages/RegisterSupplierPage"));
const ProjectWizard = lazy(() => import("./pages/ProjectWizard"));
const PricingPage = lazy(() => import("./pages/PricingPage"));
const BrowseAgenciesPage = lazy(() => import("./pages/BrowseAgenciesPage"));
const AgencyProfilePage = lazy(() => import("./pages/AgencyProfilePage"));
const ChatPage = lazy(() => import("./pages/ChatPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicyPage"));
const ProspectingPrivacyNoticePage = lazy(() => import("./pages/ProspectingPrivacyNoticePage"));
const ReportContentPage = lazy(() => import("./pages/ReportContentPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const TermsPage = lazy(() => import("./pages/TermsPage"));
const CookiePolicyPage = lazy(() => import("./pages/CookiePolicyPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const SitemapPage = lazy(() => import("./pages/SitemapPage"));
const LandingPage = lazy(() => import("./pages/LandingPage"));
const SupplierLandingPage = lazy(() => import("./pages/SupplierLandingPage"));
const AdsLandingPage = lazy(() => import("./pages/AdsLandingPage"));
const SwivrrAlternativPage = lazy(() => import("./pages/seo/SwivrrAlternativPage"));
const EditorialPolicyPage = lazy(() => import("./pages/EditorialPolicyPage"));
const MetodPage = lazy(() => import("./pages/MetodPage"));
const AdminContentPlanner = lazy(() => import("./pages/admin/AdminContentPlanner"));
const PriceGuidePage = lazy(() => import("./pages/PriceGuidePage"));

function CanonicalRoutes({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const target = canonicalPagePath(location.pathname)
  return target ? <Navigate to={{ pathname: target, search: location.search, hash: location.hash }} replace /> : <>{children}</>
}

const PillarPage = lazy(() => import("./components/seo/PillarPage"));
const SubPage = lazy(() => import("./components/seo/SubPage"));
const CitiesIndex = lazy(() => import("./components/seo/CitiesIndex"));
const ComparisonPage = lazy(() => import("./components/seo/ComparisonPage"));
const ComparisonsIndex = lazy(() => import("./components/seo/ComparisonsIndex"));
const ArticlePage = lazy(() => import("./components/seo/ArticlePage"));
const ArticlesIndex = lazy(() => import("./components/seo/ArticlesIndex"));
const ToolPage = lazy(() => import("./components/seo/ToolPage"));
const ToolsIndex = lazy(() => import("./components/seo/ToolsIndex"));

const CityOrAgencyRoute = lazy(() => import("./pages/seo/CityOrAgencyRoute"));
const AgencyCityCategoryPage = lazy(() => import("./pages/seo/AgencyCityCategoryPage"));
const AgencyCategoryPage = lazy(() => import("./pages/seo/AgencyCategoryPage"));
const ServicePage = lazy(() => import("./pages/seo/ServicePage"));
const HittaWebbbyraPage = lazy(() => import("./pages/seo/SEOLandingPages").then(m => ({ default: m.HittaWebbbyraPage })));
const HittaDigitalByraPage = lazy(() => import("./pages/seo/SEOLandingPages").then(m => ({ default: m.HittaDigitalByraPage })));
const HjalpMedHemsidaPage = lazy(() => import("./pages/seo/HjalpMedHemsidaPage"));
const PartnaAlternativPage = lazy(() => import("./pages/seo/PartnaAlternativPage"));
const BytFranPartnaPage = lazy(() => import("./pages/seo/BytFranPartnaPage"));

const SupplierLayout = lazy(() => import("@/components/SupplierLayout"));
const BuyerLayout = lazy(() => import("@/components/BuyerLayout"));
const BuyerDashboard = lazy(() => import("./pages/buyer/BuyerDashboard"));
const BuyerProjects = lazy(() => import("./pages/buyer/BuyerProjects"));
const ProjectDetail = lazy(() => import("./pages/buyer/ProjectDetail"));
const SupplierDashboard = lazy(() => import("./pages/supplier/SupplierDashboard"));
const BrowseProjects = lazy(() => import("./pages/supplier/BrowseProjects"));
const ProjectUnlock = lazy(() => import("./pages/supplier/ProjectUnlock"));
const SupplierPortals = lazy(() => import("./pages/supplier/SupplierPortals"));
const ClientPortal = lazy(() => import("./pages/ClientPortal"));
const SupplierOffers = lazy(() => import("./pages/supplier/SupplierOffers"));
const BillingPage = lazy(() => import("./pages/supplier/BillingPage"));
const ReferralPage = lazy(() => import("./pages/supplier/ReferralPage"));

const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminUserDetail = lazy(() => import("./pages/admin/AdminUserDetail"));
const AdminProjects = lazy(() => import("./pages/admin/AdminProjects"));
const AdminSuppliers = lazy(() => import("./pages/admin/AdminSuppliers"));
const AdminOffers = lazy(() => import("./pages/admin/AdminOffers"));
const AdminNotifications = lazy(() => import("./pages/admin/AdminNotifications"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));
const AdminGuides = lazy(() => import("./pages/admin/AdminGuides"));
const AdminArticleGenerator = lazy(() => import("./pages/admin/AdminArticleGenerator"));
const AdminStripeLog = lazy(() => import("./pages/admin/AdminStripeLog"));
const AdminAuditLog = lazy(() => import("./pages/admin/AdminAuditLog"));
const AdminVisitors = lazy(() => import("./pages/admin/AdminVisitors"));
const AdminMarketplaceHealth = lazy(() => import("./pages/admin/AdminMarketplaceHealth"));
const AdminFunctionLogs = lazy(() => import("./pages/admin/AdminFunctionLogs"));
const AdminProspecting = lazy(() => import("./pages/admin/AdminProspecting"));
const AdminNewsletter = lazy(() => import("./pages/admin/AdminNewsletter"));
const AdminAdsAI = lazy(() => import("./pages/admin/AdminAdsAI"));
const AdminAiVisibility = lazy(() => import("./pages/admin/AdminAiVisibility"));

const PageLoader = () => <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
const PageTracker = () => { usePageTracking(); return null; };

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
    <TooltipProvider><Sonner /><BrowserRouter><AdminToastNotifications /><AuthProvider><AccountQueryProvider><MotionConfig reducedMotion="user">
      <SkipToContent /><PageTracker /><RouteSeoGuard />
      <Suspense fallback={<PageLoader />}><div><CanonicalRoutes><Routes>
        <Route path="/ai-synlighet" element={<AiVisibilityPage />} />
        <Route path="/lokal-synlighet" element={<LocalVisibilityPage />} />
        <Route path="/" element={<Index />} />
        <Route path="/kundportal" element={<ClientPortal />} />
        <Route path="/publicera" element={<ProjectWizard />} />
        <Route path="/publicera/:kategori" element={<ProjectWizard />} />
        <Route path="/byraer" element={<BrowseAgenciesPage />} />
        <Route path="/byra/:slug" element={<AgencyProfilePage />} />
        <Route path="/priser" element={<PricingPage />} />
        <Route path="/priser/:slug" element={<PriceGuidePage />} />
        <Route path="/om-oss" element={<AboutPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/bekrafta-epost" element={<ConfirmEmailPage />} />
        <Route path="/integritetspolicy" element={<PrivacyPolicyPage />} />
        <Route path="/integritet/prospektering" element={<ProspectingPrivacyNoticePage />} />
        <Route path="/villkor" element={<TermsPage />} />
        <Route path="/cookies" element={<CookiePolicyPage />} />
        <Route path="/rapportera-innehall" element={<ReportContentPage />} />
        <Route path="/logga-in" element={<LoginPage />} />
        <Route path="/registrera" element={<RegisterPage />} />
        <Route path="/registrera/byra" element={<RegisterSupplierPage />} />
        <Route path="/aterstall-losenord" element={<ResetPasswordPage />} />
        <Route path="/sitemap" element={<SitemapPage />} />
        <Route path="/landing" element={<LandingPage />} />
        <Route path="/for-byraer" element={<SupplierLandingPage />} />
        <Route path="/jamfor-offerter" element={<AdsLandingPage />} />
        <Route path="/redaktionell-policy" element={<EditorialPolicyPage />} />
        <Route path="/metod" element={<MetodPage />} />
        <Route path="/hitta-webbyra" element={<HittaWebbbyraPage />} />
        <Route path="/hitta-digital-byra" element={<HittaDigitalByraPage />} />
        <Route path="/hjalp-med-hemsida" element={<HjalpMedHemsidaPage />} />
        <Route path="/partna-alternativ" element={<PartnaAlternativPage />} />
        <Route path="/for-byraer/byt-fran-partna" element={<BytFranPartnaPage />} />
        <Route path="/swivrr-alternativ" element={<SwivrrAlternativPage />} />
        <Route path="/artiklar" element={<ArticlesIndex />} />
        <Route path="/artiklar/:slug" element={<ArticlePage />} />
        <Route path="/verktyg" element={<ToolsIndex />} />
        <Route path="/verktyg/:slug" element={<ToolPage />} />
        <Route path="/stader" element={<CitiesIndex />} />
        <Route path="/jamfor" element={<ComparisonsIndex />} />
        <Route path="/byraer/kategori/:kategori" element={<AgencyCategoryPage />} />
        <Route path="/byraer/:stad/:kategori" element={<AgencyCityCategoryPage />} />
        <Route path="/byraer/:stad" element={<CityOrAgencyRoute />} />
        <Route path="/leveranser/:tjanst" element={<ServicePage />} />
        <Route path="/admin/innehallsplan" element={<ProtectedRoute role="admin"><AdminContentPlanner /></ProtectedRoute>} />
        <Route path="/admin/prospektering" element={<ProtectedRoute role="admin"><AdminProspecting /></ProtectedRoute>} />
        <Route path="/admin/nyhetsbrev" element={<ProtectedRoute role="admin"><AdminNewsletter /></ProtectedRoute>} />
        {COMPARISON_SLUGS.map(slug => <Route key={slug} path={`/${slug}`} element={<ComparisonPage />} />)}
        <Route path="/dashboard" element={<ProtectedRoute><DashboardRedirect /></ProtectedRoute>} />
        <Route path="/dashboard/buyer" element={<ProtectedRoute role="buyer"><BuyerLayout /></ProtectedRoute>}><Route index element={<BuyerDashboard />} /><Route path="uppdrag" element={<BuyerProjects />} /><Route path="uppdrag/:id" element={<ProjectDetail />} /><Route path="chatt" element={<ChatPage />} /><Route path="profil" element={<ProfilePage />} /></Route>
        <Route path="/dashboard/supplier" element={<ProtectedRoute role="supplier"><SupplierLayout /></ProtectedRoute>}><Route index element={<SupplierDashboard />} /><Route path="uppdrag" element={<BrowseProjects />} /><Route path="uppdrag/:id" element={<ProjectUnlock />} /><Route path="offerter" element={<SupplierOffers />} /><Route path="kundportal" element={<SupplierPortals />} /><Route path="chatt" element={<ChatPage />} /><Route path="profil" element={<ProfilePage />} /><Route path="fakturering" element={<BillingPage />} /><Route path="bjud-in" element={<ReferralPage />} /></Route>
        <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/anvandare" element={<ProtectedRoute role="admin"><AdminUsers /></ProtectedRoute>} />
        <Route path="/admin/anvandare/:id" element={<ProtectedRoute role="admin"><AdminUserDetail /></ProtectedRoute>} />
        <Route path="/admin/byraer" element={<ProtectedRoute role="admin"><AdminSuppliers /></ProtectedRoute>} />
        <Route path="/admin/uppdrag" element={<ProtectedRoute role="admin"><AdminProjects /></ProtectedRoute>} />
        <Route path="/admin/offerter" element={<ProtectedRoute role="admin"><AdminOffers /></ProtectedRoute>} />
        <Route path="/admin/notifikationer" element={<ProtectedRoute role="admin"><AdminNotifications /></ProtectedRoute>} />
        <Route path="/admin/installningar" element={<ProtectedRoute role="admin"><AdminSettings /></ProtectedRoute>} />
        <Route path="/admin/statistik" element={<ProtectedRoute role="admin"><AdminAnalytics /></ProtectedRoute>} />
        <Route path="/admin/guider" element={<ProtectedRoute role="admin"><AdminGuides /></ProtectedRoute>} />
        <Route path="/admin/artikelgenerator" element={<ProtectedRoute role="admin"><AdminArticleGenerator /></ProtectedRoute>} />
        <Route path="/admin/stripe" element={<ProtectedRoute role="admin"><AdminStripeLog /></ProtectedRoute>} />
        <Route path="/admin/audit" element={<ProtectedRoute role="admin"><AdminAuditLog /></ProtectedRoute>} />
        <Route path="/admin/besokare" element={<ProtectedRoute role="admin"><AdminVisitors /></ProtectedRoute>} />
        <Route path="/admin/marketplace-health" element={<ProtectedRoute role="admin"><AdminMarketplaceHealth /></ProtectedRoute>} />
        <Route path="/admin/edge-funktioner" element={<ProtectedRoute role="admin"><AdminFunctionLogs /></ProtectedRoute>} />
        <Route path="/admin/ads-ai" element={<ProtectedRoute role="admin"><AdminAdsAI /></ProtectedRoute>} />
        <Route path="/admin/ai-synlighet" element={<ProtectedRoute role="admin"><AdminAiVisibility /></ProtectedRoute>} />
        <Route path="/:category" element={<PillarPage />} />
        <Route path="/:category/:sub" element={<SubPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes></CanonicalRoutes></div></Suspense><CookieConsent />
    </MotionConfig></AccountQueryProvider></AuthProvider></BrowserRouter></TooltipProvider>
  </ThemeProvider>
);

export default App;
