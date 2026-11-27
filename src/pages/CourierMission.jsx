import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Phone, MapPin, Navigation, Loader2, CheckCircle2, MessageCircle } from 'lucide-react';
import AppHeader from '@/components/AppHeader';
import StatusBadge from '@/components/StatusBadge';
import PickupStep from '@/components/courier/PickupStep';
import DeliverStep from '@/components/courier/DeliverStep';
import { apiError, callTrackard, loadCourier } from '@/api/trackard';
import { currentPosition } from '@/lib/geo';
import { fcfa } from '@/lib/format';

export default function CourierMission() {
  const { id } = useParams();
  const courier = loadCourier();
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    if (!courier?.id) return;
    try {
      setData(await callTrackard('courier_feed', { courier_id: courier.id }));
    } catch (e) {
      setError(apiError(e));
    }
  }, [courier?.id]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [load]);

  const delivery = [...(data?.mine || []), ...(data?.done || [])].find((d) => d.id === id);

  const run = async (action, payload, successMessage) => {
    setBusy(action);
    setError('');
    setNotice('');
    try {
      await callTrackard(action, { courier_id: courier.id, delivery_id: id, ...payload });
      if (successMessage) setNotice(successMessage);
      await load();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy('');
    }
  };

  const startRoute = async () => {
    const position = await currentPosition();
    await run('courier_enroute', position || {}, 'Position partagée au client.');
  };

  const sharePosition = async () => {
    const position = await currentPosition();
    if (!position) {
      setNotice('Position indisponible. Activez la localisation du téléphone.');
      return;
    }
    await run('courier_location', position, 'Position mise à jour.');
  };

  // Suivi en direct : tant que la course est en route, la position est renvoyée
  // automatiquement pour alimenter la carte du client.
  useEffect(() => {
    if (!delivery || delivery.status !== 'en_route' || !courier?.id) return undefined;
    const timer = setInterval(async () => {
      const position = await currentPosition();
      if (!position) return;
      try {
        await callTrackard('courier_location', {
          courier_id: courier.id,
          delivery_id: delivery.id,
          ...position,
        });
        await load();
      } catch (e) {
        // en cas d'échec réseau, la prochaine tentative reprend
      }
    }, 25000);
    return () => clearInterval(timer);
  }, [delivery?.status, delivery?.id, courier?.id, load]);

  if (!courier) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader backTo="/livreur" backLabel="Mes courses" subtitle="Course" />
        <p className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-muted-foreground">
          Ouvrez d’abord l’app livreur. <Link to="/livreur" className="font-semibold text-foreground">Choisir mon profil</Link>
        </p>
      </div>
    );
  }

  if (!delivery) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader backTo="/livreur" backLabel="Mes courses" subtitle="Course" />
        <p className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-muted-foreground">Chargement de la course…</p>
      </div>
    );
  }

  const done = delivery.status === 'livree';

  return (
    <div className="min-h-screen bg-background pb-24">
      <AppHeader backTo="/livreur" backLabel="Mes courses" subtitle={`Course ${delivery.code}`} />

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5 sm:px-8">
        <div className="soft-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{delivery.code}</p>
              <h1 className="mt-1 text-xl font-semibold">{delivery.package_desc || 'Colis'}</h1>
              <p className="mt-0.5 text-xs text-muted-foreground capitalize">{delivery.package_size} · {delivery.time_slot || 'dès que possible'}</p>
            </div>
            <span className="rounded-2xl bg-secondary px-3 py-2 text-sm font-bold text-secondary-foreground">{fcfa(delivery.fee)}</span>
          </div>
          <div className="mt-3"><StatusBadge status={delivery.status} /></div>
        </div>

        <div className="soft-card divide-y divide-border/70">
          <div className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">1 · Retrait</p>
            <p className="mt-1.5 text-base font-semibold leading-snug">{delivery.pickup_landmark}</p>
            <p className="text-sm text-muted-foreground">{delivery.pickup_address}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <a href={`tel:${delivery.merchant_phone}`} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3.5 py-2 text-xs font-bold">
                <Phone className="h-3.5 w-3.5" /> {delivery.merchant_name}
              </a>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${delivery.pickup_landmark} ${delivery.pickup_address}`)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-xs font-bold"
              >
                <Navigation className="h-3.5 w-3.5" /> Itinéraire
              </a>
            </div>
          </div>

          <div className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">2 · Livraison</p>
            <p className="mt-1.5 text-base font-semibold leading-snug">{delivery.dropoff_landmark}</p>
            <p className="text-sm text-muted-foreground">{delivery.dropoff_address}</p>
            {delivery.dropoff_notes ? (
              <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">{delivery.dropoff_notes}</p>
            ) : null}
            <div className="mt-2 flex flex-wrap gap-2">
              <a href={`tel:${delivery.client_phone}`} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3.5 py-2 text-xs font-bold">
                <Phone className="h-3.5 w-3.5" /> {delivery.client_name}
              </a>
              <a
                href={`https://wa.me/${delivery.client_phone.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-xs font-bold"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${delivery.dropoff_landmark} ${delivery.dropoff_address}`)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-xs font-bold"
              >
                <MapPin className="h-3.5 w-3.5" /> Itinéraire
              </a>
            </div>
          </div>
        </div>

        {notice ? <p className="rounded-2xl border border-secondary/20 bg-accent px-4 py-2.5 text-xs font-semibold text-accent-foreground">{notice}</p> : null}

        {done ? (
          <div className="soft-card bg-secondary p-6 text-center text-secondary-foreground">
            <CheckCircle2 className="mx-auto h-10 w-10" />
            <p className="mt-3 text-lg font-semibold">Course terminée</p>
            <p className="mt-1 text-sm text-secondary-foreground/70">Paiement libéré : {fcfa(delivery.fee)}</p>
            <Link to="/livreur" className="mt-4 inline-flex rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">
              Reprendre des courses
            </Link>
          </div>
        ) : delivery.status === 'acceptee' ? (
          <PickupStep onConfirm={(proofUri) => run('courier_pickup', { proof_uri: proofUri })} busy={busy === 'courier_pickup'} error={error} />
        ) : delivery.status === 'retiree' ? (
          <div className="soft-card p-5">
            <h2 className="text-lg font-semibold">Colis en main</h2>
            <p className="mt-1 text-sm text-muted-foreground">Partagez votre position : le client suit votre progression en direct.</p>
            <button
              type="button"
              onClick={startRoute}
              disabled={busy === 'courier_enroute'}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-4 text-base font-bold text-primary-foreground disabled:opacity-50"
            >
              {busy === 'courier_enroute' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Navigation className="h-5 w-5" />}
              Je pars vers le client
            </button>
            {error ? <p className="mt-3 rounded-xl bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">{error}</p> : null}
          </div>
        ) : (
          <>
            <DeliverStep
              onConfirm={({ code, proof_uri }) => run('courier_deliver', { code, proof_uri })}
              busy={busy === 'courier_deliver'}
              error={error}
            />
            <button
              type="button"
              onClick={sharePosition}
              disabled={busy === 'courier_location'}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card px-5 py-3.5 text-sm font-bold"
            >
              {busy === 'courier_location' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Navigation className="h-4 w-4" />}
              Partager ma position au client
            </button>
          </>
        )}
      </main>
    </div>
  );
}