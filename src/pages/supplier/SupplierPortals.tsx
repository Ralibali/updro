import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "@/lib/router-compat";
import { ArrowLeft, ArrowRight, FolderOpen, Plus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import PortalForm from "@/components/portal/PortalForm";
import PortalWorkspace from "@/components/portal/PortalWorkspace";
import {
  createPortal,
  listPortals,
  portalDate,
  type PortalSummary,
} from "@/lib/agencyPortal";

export default function SupplierPortals() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const id = params.get("id");
  const [portals, setPortals] = useState<PortalSummary[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const creationId = useRef<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setPortals(await listPortals());
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Portalerna kunde inte hämtas.",
      );
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    setPortals([]);
    if (user && !id) void load();
  }, [load, user, id]);
  if (id)
    return (
      <div className="space-y-6">
        <Button className="workspace-pill" variant="outline" onClick={() => setParams({})}>
          <ArrowLeft aria-hidden="true" className="mr-2 h-4 w-4" />Alla kundportaler
        </Button>
        <PortalWorkspace key={id} id={id} />
      </div>
    );
  return (
    <div className="space-y-6">
      <header className="workspace-header">
        <div className="min-w-0">
          <h1 className="workspace-title">Kundportaler</h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
            Samla brief, leveranser och godkända tillägg för dina egna kunder och
            uppdrag via Updro.
          </p>
        </div>
      </header>
      <div className="workspace-grid-2">
        <section aria-label="Era kundportaler" className="min-w-0">
          {loading ? (
            <p role="status" className="workspace-card workspace-card--white text-sm text-muted-foreground">Hämtar kundportaler…</p>
          ) : error ? (
            <div role="alert" className="workspace-card workspace-card--white">
              <p>{error}</p>
              <Button variant="outline" className="workspace-pill mt-4" onClick={() => void load()}>Försök igen</Button>
            </div>
          ) : portals.length === 0 ? (
            <div className="workspace-empty-state">
              <FolderOpen aria-hidden="true" className="mx-auto mb-4 h-6 w-6" />
              <h2 className="workspace-subheading">Din första kundportal</h2>
              <p className="text-sm text-muted-foreground">Skapa en portal när du har ett uppdrag att samla här. Brief, leveranser och kundbeslut följer med genom samarbetet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {portals.map(portal => (
                <Link key={portal.id} to={`?id=${portal.id}`} className="workspace-card workspace-card--white group block transition-colors hover:!border-foreground/50">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="workspace-project-meta break-words">{portal.clientName}</p>
                    <span className={'workspace-badge ' + (portal.isOpen ? 'workspace-badge--ok' : '')}>{portal.isOpen ? 'Pågående' : 'Avslutad'}</span>
                  </div>
                  <h2 className="mt-4 text-xl font-bold leading-tight tracking-tight break-words">{portal.title}</h2>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                    <p className="workspace-project-meta">Uppdaterad {portalDate(portal.updatedAt)}</p>
                    <span className="inline-flex items-center gap-2 text-sm font-medium">Öppna portal<ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
        <div className="min-w-0 space-y-4">
          <details className="workspace-card" open={!loading && !error && portals.length === 0}>
            <summary className="cursor-pointer font-semibold">
              <span className="inline-flex items-center gap-2"><Plus aria-hidden="true" className="h-4 w-4" />Ny portal för en egen kund</span>
            </summary>
            <div className="pt-4">
              <PortalForm
                revision={0}
                busy={busy}
                fields={[
                  { name: "title", label: "Uppdragets namn" },
                  { name: "clientName", label: "Kundens namn" },
                  {
                    name: "clientContact",
                    label: "Kundkontakt, endast för byrån",
                    optional: true,
                    max: 300,
                  },
                  {
                    name: "ownerContact",
                    label: "Byråkontakt, synlig för kunden",
                    optional: true,
                    max: 300,
                  },
                  {
                    name: "brief",
                    label: "Inledande brief",
                    optional: true,
                    multiline: true,
                    max: 10000,
                  },
                ]}
                submitLabel="Skapa kundportal"
                onSubmit={async (data) => {
                  setBusy(true);
                  try {
                    creationId.current ??= crypto.randomUUID();
                    const portal = await createPortal(creationId.current, data);
                    creationId.current = null;
                    setParams({ id: portal.id });
                    return true;
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </div>
          </details>
          <p className="text-sm text-muted-foreground">
            För ett accepterat Updro-uppdrag kan du också öppna portalen direkt från{" "}
            <Link
              className="underline text-primary"
              to="/dashboard/supplier/offerter"
            >
              Mina offerter
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
