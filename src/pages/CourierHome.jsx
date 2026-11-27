import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bike, RefreshCw, ArrowRight, Wallet, ShieldAlert, CheckCircle2, LogOut, Loader2, History } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import AppHeader from '@/components/AppHeader';
import AvailableJobCard from '@/components/courier/AvailableJobCard';
import StatusBadge from '@/components/StatusBadge';
import { apiError, callTrackard, saveCourier } from '@/api/trackard';
import { fcfa, timeAgo } from '@/lib/format';
import { usePreferences } from '@/lib/preferences';

export default function CourierHome() {
  const navigate = useNavigate();
  const { tr } = usePreferences();
  const [user, setUser] = useState(null);
  const [courier, setCourier] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const me = await base44.auth.me();
        if (me.role === 'admin') {
          navigate('/admin', { replace: true });
          return;
        }
        if (me.account_type !== 'livreur') {
          navigate('/espace', { replace: true });
          return;
        }
        setUser(me);
        const { courier: profile } = await callTrackard('courier_me');
        saveCourier(profile);
        setCourier(profile);
      } catch (e) {
        if (e?.response?.status === 401 || e?.status === 401) {
          base44.auth.redirectToLogin('/livreur');
          return;
        }
        setError(apiError(e));
        setLoading(false);
      }
    })();
  }, [navigate]);

  const load = useCallback(async () => {
    if (!courier?.id) return;
    try {
      setData(await callTrackard('courier_feed', { courier_id: courier.id }));
      setError('');
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }, [courier?.id]);

  useEffect(() => {
    if (!courier?.id) return undefined;
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [load, courier?.id]);

  const accept = async (delivery) => {
    setBusyId(delivery.id);
    setError('');
    try {
      await callTrackard('courier_accept', { courier_id: courier.id, delivery_id: delivery.id });
      navigate(`/livreur/course/${delivery.id}`);
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusyId('');
    }
  };

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const profile = data?.courier || courier || {};
  const mine = data?.mine || [];
  const available = data?.available || [];
  const done = data?.done || [];

  return (
    <div className="min-h-screen bg-background pb-24">
      <AppHeader
        subtitle={`${profile.full_name || user.display_name || ''} · ${tr('Espace livreur', 'Courier space')}`}
        right={
          <div className="flex items-center gap-2">
            <Link
              to="/historique"
              aria-label={tr('Historique', 'History')}
              className="inline-flex items-center rounded-full border border-border p-2.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <History className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => base44.auth.logout('/')}
              aria-label={tr('Se déconnecter', 'Sign out')}
              className="inline-flex items-center rounded-full border border-border p-2.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        }
      />

      <main className="mx-auto max-w-2xl space-y-6 px-4 py-5 sm:px-8">
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: tr("Aujourd'hui", 'Today'), value: data?.stats?.today ?? 0, icon: Bike },
            { label: tr('Gains cumulés', 'Total earnings'), value: fcfa(data?.stats?.earnings || 0), icon: Wallet },
            { label: tr('Courses livrées', 'Delivered'), value: data?.stats?.total ?? 0, icon: CheckCircle2 },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="soft-card p-3.5">
              <Icon className="h-4 w-4 text-primary" />
              <p className="mt-2 font-display text-lg font-semibold leading-none">{value}</p>
              <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>

        {profile.status !== 'verifie' ? (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-amber-900">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="text-sm font-semibold">{tr('Compte en attente de validation', 'Account awaiting validation')}</p>
              <p className="text-xs">
                {tr(
                  'Vous pouvez déjà prendre des courses : vos gains restent bloqués jusqu’à la validation de votre profil.',
                  'You can already take deliveries: your earnings are held until your profile is verified.'
                )}
              </p>
            </div>
          </div>
        ) : null}

        {mine.length ? (
          <section>
            <h2 className="mb-2.5 text-lg font-semibold">{tr('Ma course en cours', 'My current delivery')}</h2>
            <div className="space-y-2.5">
              {mine.map((delivery) => (
                <Link key={delivery.id} to={`/livreur/course/${delivery.id}`} className="soft-card block bg-secondary p-4 text-secondary-foreground">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-secondary-foreground/60">{delivery.code}</p>
                    <span className="pill bg-white/15 text-[10px] text-secondary-foreground">
                      {delivery.status === 'acceptee'
                        ? tr('Aller au retrait', 'Go to pickup')
                        : delivery.status === 'retiree'
                          ? tr('Partir vers le client', 'Head to the customer')
                          : tr('En route', 'On the way')}
                    </span>
                  </div>
                  <p className="mt-2 text-base font-semibold">{delivery.dropoff_landmark}</p>
                  <p className="text-xs text-secondary-foreground/70">{delivery.items_summary || delivery.dropoff_address}</p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold">
                    {tr('Continuer la course', 'Continue the delivery')} <ArrowRight className="h-4 w-4" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-lg font-semibold">{tr('Courses à livrer', 'Deliveries to run')}</h2>
            <div className="flex items-center gap-3">
              <Link to="/livreur/courses" className="text-xs font-semibold text-primary">
                {tr('Toutes les courses', 'All deliveries')}
              </Link>
              <button type="button" onClick={load} className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> {tr('Actualiser', 'Refresh')}
              </button>
            </div>
          </div>
          {error ? <p className="mb-3 rounded-xl bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">{error}</p> : null}
          {loading ? (
            <p className="py-6 text-sm text-muted-foreground">{tr('Recherche des courses proches…', 'Looking for nearby deliveries…')}</p>
          ) : available.length ? (
            <div className="space-y-3">
              {available.map((delivery) => (
                <AvailableJobCard key={delivery.id} delivery={delivery} onAccept={accept} busy={busyId === delivery.id} />
              ))}
            </div>
          ) : (
            <div className="soft-card px-5 py-10 text-center">
              <p className="text-sm font-semibold">{tr('Aucune course en attente', 'No delivery waiting')}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {tr('Restez connecté : la liste se met à jour automatiquement.', 'Stay online: the list refreshes automatically.')}
              </p>
            </div>
          )}
        </section>

        {done.length ? (
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{tr('Dernières livraisons', 'Latest deliveries')}</h2>
              <Link to="/historique" className="text-xs font-semibold text-primary">
                {tr("Tout l'historique", 'Full history')}
              </Link>
            </div>
            <ul className="soft-card divide-y divide-border/70">
              {done.map((delivery) => (
                <li key={delivery.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{delivery.dropoff_landmark}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {delivery.code} · {timeAgo(delivery.delivered_at)}
                    </p>
                  </div>
                  <StatusBadge status={delivery.status} />
                  <span className="text-sm font-bold text-secondary">{fcfa(delivery.fee)}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  );
}