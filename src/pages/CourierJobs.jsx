import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, RefreshCw, MapPin, Inbox, LayoutGrid } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import AppHeader from '@/components/AppHeader';
import JobOfferCard from '@/components/courier/JobOfferCard';
import { apiError, callTrackard, saveCourier } from '@/api/trackard';
import { matchesZone } from '@/lib/zone';
import { usePreferences } from '@/lib/preferences';

export default function CourierJobs() {
  const navigate = useNavigate();
  const { tr } = usePreferences();
  const [user, setUser] = useState(null);
  const [courier, setCourier] = useState(null);
  const [available, setAvailable] = useState([]);
  const [zone, setZone] = useState('');
  const [everyZone, setEveryZone] = useState(false);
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
        setZone(profile?.zone || '');
      } catch (e) {
        if (e?.response?.status === 401 || e?.status === 401) {
          base44.auth.redirectToLogin('/livreur/courses');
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
      const feed = await callTrackard('courier_feed', { courier_id: courier.id });
      setAvailable(feed.available || []);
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
      load();
    } finally {
      setBusyId('');
    }
  };

  const decline = async (delivery) => {
    setBusyId(delivery.id);
    setError('');
    try {
      await callTrackard('courier_decline', { courier_id: courier.id, delivery_id: delivery.id });
      setAvailable((current) => current.filter((item) => item.id !== delivery.id));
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

  const offers = everyZone ? available : available.filter((delivery) => matchesZone(delivery, zone));

  return (
    <div className="min-h-screen bg-background pb-24">
      <AppHeader
        backTo="/livreur"
        backLabel={tr('Mon espace', 'My space')}
        subtitle={tr('Courses disponibles', 'Available deliveries')}
        right={
          <button
            type="button"
            onClick={load}
            aria-label={tr('Actualiser', 'Refresh')}
            className="inline-flex items-center rounded-full border border-border p-2.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        }
      />

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5 sm:px-8">
        <div className="soft-card p-4">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent">
              <MapPin className="h-4 w-4 text-accent-foreground" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{tr('Ma zone de livraison', 'My delivery zone')}</p>
              <input
                value={zone}
                onChange={(event) => setZone(event.target.value)}
                placeholder={tr('Ex : Bè, Adidogomé…', 'e.g. Be, Adidogome…')}
                className="mt-1 w-full border-b border-border bg-transparent pb-1 text-[15px] font-semibold outline-none focus:border-primary"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEveryZone((current) => !current)}
            className={`mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
              everyZone ? 'bg-foreground text-background' : 'border border-border bg-card text-muted-foreground'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            {everyZone ? tr('Afficher uniquement ma zone', 'Show my zone only') : tr('Afficher toutes les zones', 'Show all zones')}
          </button>
        </div>

        {error ? (
          <p className="rounded-xl bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">{error}</p>
        ) : null}

        <div className="flex items-end justify-between">
          <h2 className="text-lg font-semibold">{tr('Courses à prendre', 'Deliveries to take')}</h2>
          <span className="text-xs font-medium text-muted-foreground">
            {offers.length} {tr('offre(s)', 'offer(s)')}
          </span>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> {tr('Chargement des courses…', 'Loading deliveries…')}
          </div>
        ) : offers.length ? (
          <div className="space-y-3">
            {offers.map((delivery) => (
              <JobOfferCard
                key={delivery.id}
                delivery={delivery}
                onAccept={accept}
                onDecline={decline}
                busy={busyId === delivery.id}
              />
            ))}
          </div>
        ) : (
          <div className="soft-card flex flex-col items-center px-6 py-12 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-muted">
              <Inbox className="h-6 w-6 text-muted-foreground" />
            </span>
            <h3 className="mt-4 text-lg font-semibold">
              {everyZone ? tr('Aucune course disponible', 'No delivery available') : tr('Aucune course dans cette zone', 'No delivery in this zone')}
            </h3>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              {everyZone
                ? tr('Les nouvelles courses des commerçants apparaîtront ici.', 'New merchant deliveries will appear here.')
                : tr(
                    'Élargissez votre zone ou affichez toutes les zones pour voir les autres courses.',
                    'Widen your zone or show all zones to see other deliveries.'
                  )}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}