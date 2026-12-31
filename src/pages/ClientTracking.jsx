import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Phone, MapPin, Navigation, ShieldCheck, Loader2, CheckCircle2, KeyRound } from 'lucide-react';
import BrandMark from '@/components/BrandMark';
import DeliverySteps from '@/components/DeliverySteps';
import LiveMap from '@/components/tracking/LiveMap';
import useDeliveryLive from '@/hooks/useDeliveryLive';
import DisputeForm from '@/components/tracking/DisputeForm';
import { apiError, callTrackard } from '@/api/trackard';
import { fcfa, timeAgo, shortTime } from '@/lib/format';
import { STATUS, PAYMENT_STATUS, PAYMENT_LABEL } from '@/lib/status';

export default function ClientTracking() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [disputeBusy, setDisputeBusy] = useState(false);
  const [disputeError, setDisputeError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [live, setLive] = useState(null);

  const load = useCallback(async () => {
    try {
      setData(await callTrackard('track', { token }));
      setError('');
      setUpdatedAt(new Date().toISOString());
    } catch (e) {
      setError(apiError(e));
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  // Statut et position mis à jour en continu, sans recharger toute la page.
  useDeliveryLive({ token, id: data?.delivery?.id, onSnapshot: setLive, onStatusChange: load });

  const openDispute = async (values) => {
    setDisputeBusy(true);
    setDisputeError('');
    try {
      await callTrackard('open_dispute', { token, opened_by: 'client', ...values });
      await load();
    } catch (e) {
      setDisputeError(apiError(e));
    } finally {
      setDisputeBusy(false);
    }
  };

  if (error && !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
        <BrandMark />
        <p className="mt-6 text-lg font-semibold">{error}</p>
        <Link to="/suivi" className="mt-4 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background">
          Essayer un autre code
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const d = { ...data.delivery, ...(live || {}) };
  const restricted = Boolean(data.delivery.restricted || d.restricted);
  const proofs = data.proofs?.[d.id] || {};
  const meta = STATUS[d.status] || STATUS.en_attente;
  const delivered = d.status === 'livree';
  const payment = PAYMENT_STATUS[d.payment_status] || PAYMENT_STATUS.en_attente;
  const openDisputeExists = (data.disputes || []).some((x) => x.status !== 'resolu');

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex w-full max-w-lg items-center justify-between px-5 py-4">
        <BrandMark />
        <span className="pill border border-border bg-card text-[10px] uppercase tracking-wide text-muted-foreground">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
          suivi en direct
        </span>
      </header>

      <main className="mx-auto w-full max-w-lg space-y-3 px-4 pb-14">
        {restricted ? (
          <section className="soft-card p-4 text-xs text-muted-foreground">
            Suivi limité par code : pour afficher le code de remise, l’adresse et les coordonnées du livreur, utilisez le lien privé reçu par SMS.
          </section>
        ) : null}
        <section className={`rounded-[1.75rem] px-5 py-6 ${delivered ? 'bg-secondary text-secondary-foreground' : 'bg-primary text-primary-foreground'}`}>
          <p className="text-[11px] uppercase tracking-[0.16em] opacity-70">Course {d.code}</p>
          <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-semibold leading-tight">
            {delivered ? <CheckCircle2 className="h-6 w-6" /> : null}
            {delivered ? 'Colis remis' : meta.label}
          </h1>
          <p className="mt-1 text-sm opacity-80">{meta.hint}</p>
          {d.last_location_at && d.status === 'en_route' ? (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-semibold">
              <Navigation className="h-3.5 w-3.5" /> Position actualisée {timeAgo(d.last_location_at)}
            </p>
          ) : null}
        </section>

        {!restricted && !delivered && d.status !== 'annulee' && d.delivery_code ? (
          <section className="soft-card p-5">
            <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              <KeyRound className="h-3.5 w-3.5" /> Votre code de remise
            </p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="font-display text-4xl font-semibold tracking-[0.35em] text-primary">{d.delivery_code}</p>
              <span className="max-w-[9rem] text-[11px] leading-snug text-muted-foreground">
                À donner uniquement au moment de recevoir le colis.
              </span>
            </div>
          </section>
        ) : null}

        <section className="soft-card p-5">
          <DeliverySteps status={d.status} />
        </section>

        <section className="soft-card p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Livreur</p>
          {d.courier_name ? (
            <div className="mt-3 flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-secondary text-base font-semibold text-secondary-foreground">
                {d.courier_name.slice(0, 1)}
              </span>
              <div className="flex-1">
                <p className="text-sm font-semibold">{d.courier_name}</p>
                <p className="text-xs text-muted-foreground">Livreur vérifié Pléchap</p>
              </div>
              {d.courier_phone ? (
                <a href={`tel:${d.courier_phone}`} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3.5 py-2.5 text-xs font-bold">
                  <Phone className="h-3.5 w-3.5" /> Appeler
                </a>
              ) : null}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">Recherche d’un livreur proche de la boutique…</p>
          )}
        </section>

        {d.status === 'en_route' && d.courier_lat && d.courier_lng ? (
          <section className="soft-card p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Position du livreur</p>
              <p className="text-[11px] text-muted-foreground">{d.last_location_at ? timeAgo(d.last_location_at) : ''}</p>
            </div>
            <div className="mt-3">
              <LiveMap lat={d.courier_lat} lng={d.courier_lng} label={d.courier_name || 'Livreur'} />
            </div>
          </section>
        ) : null}

        {!restricted ? (
          <section className="soft-card p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Adresse de livraison</p>
            <p className="mt-2 flex items-start gap-2 text-sm font-semibold">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>{d.dropoff_landmark}<span className="block text-xs font-normal text-muted-foreground">{d.dropoff_address}</span></span>
            </p>
            {d.dropoff_notes ? <p className="mt-2 rounded-xl bg-muted/70 px-3 py-2 text-xs text-muted-foreground">{d.dropoff_notes}</p> : null}
            <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-3 text-xs">
              <span className="text-muted-foreground">{PAYMENT_LABEL[d.payment_method]} · {fcfa(d.fee)}</span>
              <span className={`font-semibold ${payment.tone}`}>{payment.label}</span>
            </div>
          </section>
        ) : null}

        {proofs.pickup_url || proofs.delivery_url ? (
          <section className="soft-card p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Preuves</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {proofs.pickup_url ? <img src={proofs.pickup_url} alt="Preuve de retrait" className="h-28 w-full rounded-xl object-cover" /> : null}
              {proofs.delivery_url ? <img src={proofs.delivery_url} alt="Preuve de remise" className="h-28 w-full rounded-xl object-cover" /> : null}
            </div>
          </section>
        ) : null}

        <div className="flex items-center justify-between px-1 pt-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-secondary" /> Paiement protégé par Pléchap
          </p>
          <p className="text-[11px] text-muted-foreground">maj {updatedAt ? shortTime(updatedAt) : '—'}</p>
        </div>

        {openDisputeExists ? (
          <p className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
            Un litige est ouvert sur cette course. Notre équipe vous contacte.
          </p>
        ) : (
          <div className="pt-1">
            <DisputeForm onSubmit={openDispute} busy={disputeBusy} error={disputeError} />
          </div>
        )}

        <footer className="pt-4 text-center text-[11px] text-muted-foreground">
          <Link to="/" className="font-semibold text-foreground">Pléchap</Link> · livraison locale sécurisée, Lomé
        </footer>
      </main>
    </div>
  );
}