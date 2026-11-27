import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, AlertTriangle, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import AppHeader from '@/components/AppHeader';
import AdminStats from '@/components/admin/AdminStats';
import CourierRow from '@/components/admin/CourierRow';
import AddCourierForm from '@/components/admin/AddCourierForm';
import DisputeCard from '@/components/admin/DisputeCard';
import AccountsPanel from '@/components/admin/AccountsPanel';
import StatusBadge from '@/components/StatusBadge';
import { apiError, callTrackard } from '@/api/trackard';
import { useDeliveriesLive } from '@/hooks/useDeliveryLive';
import { fcfa, timeAgo } from '@/lib/format';

const TABS = [
  { key: 'courses', label: 'Courses' },
  { key: 'livreurs', label: 'Livreurs' },
  { key: 'comptes', label: 'Comptes' },
  { key: 'litiges', label: 'Litiges' },
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('courses');
  const [data, setData] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [error, setError] = useState('');
  const [busyCourier, setBusyCourier] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const me = await base44.auth.me();
        if (me.role !== 'admin') {
          navigate('/espace', { replace: true });
          return;
        }
        setIsAdmin(true);
      } catch {
        base44.auth.redirectToLogin('/admin');
      }
    })();
  }, [navigate]);

  const load = useCallback(async () => {
    try {
      setData(await callTrackard('admin_overview'));
      setError('');
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return undefined;
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load, isAdmin]);

  const deliveryIds = (data?.deliveries || []).map((delivery) => delivery.id);

  useDeliveriesLive({ ids: deliveryIds, onChange: load });

  const validateCourier = async (courier, status) => {
    setBusyCourier(courier.id);
    try {
      await callTrackard('admin_validate_courier', { courier_id: courier.id, status });
      await load();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusyCourier('');
    }
  };

  const resolveDispute = async (dispute, resolution) => {
    try {
      await callTrackard('admin_resolve_dispute', { dispute_id: dispute.id, resolution });
      await load();
    } catch (e) {
      setError(apiError(e));
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const deliveries = data?.deliveries || [];
  const couriers = data?.couriers || [];
  const disputes = data?.disputes || [];

  return (
    <div className="min-h-screen bg-background pb-16">
      <AppHeader
        backTo="/"
        backLabel="Accueil"
        subtitle="Console Pléchap · supervision"
        right={
          <button onClick={load} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-2 text-xs font-semibold text-muted-foreground">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> <span className="hidden sm:inline">Actualiser</span>
          </button>
        }
      />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-8">
        <AdminStats stats={data?.stats || {}} />

        {error ? <p className="rounded-2xl bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

        <div className="flex gap-2">
          {TABS.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                tab === item.key ? 'bg-foreground text-background' : 'border border-border bg-card text-muted-foreground'
              }`}
            >
              {item.label}
              {item.key === 'litiges' && data?.stats?.disputes ? ` (${data.stats.disputes})` : ''}
            </button>
          ))}
        </div>

        {tab === 'courses' ? (
          <div className="soft-card overflow-hidden">
            <div className="hidden gap-3 border-b border-border/70 bg-muted/40 px-4 py-2.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground sm:grid sm:grid-cols-[1fr_1fr_1fr_auto_auto]">
              <span>Course / client</span>
              <span>Commerçant</span>
              <span>Livreur</span>
              <span>Frais</span>
              <span>Statut</span>
            </div>
            {deliveries.length ? (
              deliveries.map((d) => (
                <div key={d.id} className="grid gap-1.5 border-b border-border/60 px-4 py-3 last:border-0 sm:grid-cols-[1fr_1fr_1fr_auto_auto] sm:items-center sm:gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-muted-foreground">
                      {d.code}
                      {d.dispute_open ? <AlertTriangle className="h-3 w-3 text-amber-600" /> : null}
                    </p>
                    <p className="truncate text-sm font-semibold">{d.client_name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{d.dropoff_landmark}</p>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{d.merchant_name}</p>
                  <p className="truncate text-xs text-muted-foreground">{d.courier_name || '—'}</p>
                  <p className="text-xs font-semibold">{fcfa(d.fee)}</p>
                  <div className="flex items-center gap-2 sm:justify-end">
                    <StatusBadge status={d.status} />
                    <span className="text-[10px] text-muted-foreground sm:hidden">{timeAgo(d.created_date)}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">Aucune course pour le moment.</p>
            )}
          </div>
        ) : null}

        {tab === 'livreurs' ? (
          <div className="space-y-3">
            <AddCourierForm onCreated={load} />
            <div className="soft-card overflow-hidden">
              {couriers.length ? (
                couriers.map((courier) => (
                  <CourierRow key={courier.id} courier={courier} onValidate={validateCourier} busy={busyCourier === courier.id} />
                ))
              ) : (
                <p className="px-4 py-10 text-center text-sm text-muted-foreground">Aucun livreur enregistré.</p>
              )}
            </div>
          </div>
        ) : null}

        {tab === 'comptes' ? <AccountsPanel /> : null}

        {tab === 'litiges' ? (
          <div className="grid gap-3 md:grid-cols-2">
            {disputes.length ? (
              disputes.map((dispute) => <DisputeCard key={dispute.id} dispute={dispute} onResolve={resolveDispute} />)
            ) : (
              <p className="soft-card px-4 py-10 text-center text-sm text-muted-foreground md:col-span-2">Aucun litige. Tout va bien.</p>
            )}
          </div>
        ) : null}

        <p className="rounded-2xl bg-muted/60 px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
          Console de supervision : attribuer les litiges, vérifier les livreurs, suivre les séquestres. Les encaissements
          Mobile Money affichés proviennent du registre Pléchap (mise en service opérateur à connecter).
        </p>
      </main>
    </div>
  );
}