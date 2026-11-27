import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Phone, MapPin, Clock, Wallet, Package, Copy, Check, XCircle, MessageCircle } from 'lucide-react';
import AppHeader from '@/components/AppHeader';
import StatusBadge from '@/components/StatusBadge';
import DeliverySteps, { ActivityLog } from '@/components/DeliverySteps';
import CourierAssign from '@/components/merchant/CourierAssign';
import MerchantHandover from '@/components/merchant/MerchantHandover';
import { apiError, callTrackard } from '@/api/trackard';
import { fcfa, dateTime } from '@/lib/format';
import { PAYMENT_LABEL, PAYMENT_LABEL_EN, PAYMENT_STATUS } from '@/lib/status';
import { usePreferences } from '@/lib/preferences';

export default function MerchantDelivery() {
  const { id } = useParams();
  const { lang, tr } = usePreferences();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await callTrackard('merchant_feed'));
    } catch (e) {
      setError(apiError(e));
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 12000);
    return () => clearInterval(timer);
  }, [load]);

  const delivery = data?.deliveries?.find((d) => d.id === id);
  const proofs = data?.proofs?.[id] || {};
  const link = delivery ? `${window.location.origin}/suivi/${delivery.tracking_token}` : '';

  const copyLink = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const cancel = async () => {
    if (!window.confirm(tr('Annuler cette course ?', 'Cancel this delivery?'))) return;
    setCancelling(true);
    try {
      await callTrackard('merchant_cancel', { delivery_id: id });
      await load();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setCancelling(false);
    }
  };

  if (!delivery) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader backTo="/commercant" subtitle={tr('Détail de la course', 'Delivery detail')} />
        <div className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-muted-foreground">
          {error || tr('Chargement de la course…', 'Loading the delivery…')}
        </div>
      </div>
    );
  }

  const payment = PAYMENT_STATUS[delivery.payment_status] || PAYMENT_STATUS.en_attente;
  const paymentLabel = lang === 'en' ? payment.label_en : payment.label;
  const methodLabel = lang === 'en' ? PAYMENT_LABEL_EN[delivery.payment_method] : PAYMENT_LABEL[delivery.payment_method];

  return (
    <div className="min-h-screen bg-background pb-16">
      <AppHeader backTo="/commercant" subtitle={`${tr('Course', 'Delivery')} ${delivery.code}`} />
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6 sm:px-8">
        <div className="soft-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{delivery.code}</p>
              <h1 className="mt-1 text-xl font-semibold">{delivery.client_name}</h1>
              <p className="mt-0.5 text-xs text-muted-foreground">{delivery.client_phone}</p>
            </div>
            <StatusBadge status={delivery.status} size="lg" />
          </div>
          <div className="mt-5 border-t border-border/70 pt-4">
            <DeliverySteps status={delivery.status} />
          </div>
        </div>

        {delivery.items?.length ? (
          <div className="soft-card p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {tr('Produits confiés', 'Products handed over')}
            </p>
            <ul className="mt-3 space-y-2">
              {delivery.items.map((item, index) => (
                <li key={`${item.name}-${index}`} className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold">
                    {item.qty}× {item.name}
                  </span>
                  <span className="text-xs text-muted-foreground">{fcfa(item.price * item.qty)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="soft-card p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" /> {tr('Retrait', 'Pickup')}
            </p>
            <p className="mt-2 text-sm font-semibold">{delivery.pickup_landmark}</p>
            <p className="text-xs text-muted-foreground">{delivery.pickup_address}</p>
          </div>
          <div className="soft-card p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" /> {tr('Livraison', 'Delivery')}
            </p>
            <p className="mt-2 text-sm font-semibold">{delivery.dropoff_landmark}</p>
            <p className="text-xs text-muted-foreground">{delivery.dropoff_address}</p>
            {delivery.dropoff_notes ? <p className="mt-1.5 rounded-lg bg-muted/70 px-2 py-1 text-[11px] text-muted-foreground">{delivery.dropoff_notes}</p> : null}
          </div>
        </div>

        <div className="soft-card grid grid-cols-2 gap-4 p-5 sm:grid-cols-3">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"><Clock className="h-3.5 w-3.5" /> {tr('Créneau', 'Time slot')}</p>
            <p className="mt-1 text-sm font-semibold">{delivery.time_slot || tr('Dès que possible', 'As soon as possible')}</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"><Package className="h-3.5 w-3.5" /> {tr('Colis', 'Parcel')}</p>
            <p className="mt-1 text-sm font-semibold capitalize">{delivery.package_size}</p>
            <p className="text-xs text-muted-foreground">{delivery.items_summary || delivery.package_desc || '—'}</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"><Wallet className="h-3.5 w-3.5" /> {tr('Paiement', 'Payment')}</p>
            <p className="mt-1 text-sm font-semibold">{fcfa(delivery.fee)}</p>
            <p className={`text-xs ${payment.tone}`}>{paymentLabel}</p>
            <p className="text-[11px] text-muted-foreground">{methodLabel}</p>
          </div>
        </div>

        {delivery.courier_name ? (
          <div className="soft-card flex items-center gap-3 p-4">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
              {delivery.courier_name.slice(0, 1)}
            </span>
            <div className="flex-1">
              <p className="text-sm font-semibold">{delivery.courier_name}</p>
              <p className="text-xs text-muted-foreground">{tr('Livreur Pléchap', 'Pléchap courier')} · {delivery.courier_phone}</p>
            </div>
            <a href={`tel:${delivery.courier_phone}`} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-2 text-xs font-semibold">
              <Phone className="h-3.5 w-3.5" /> {tr('Appeler', 'Call')}
            </a>
          </div>
        ) : null}

        {delivery.status === 'en_attente' ? (
          <div className="soft-card space-y-3 p-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{tr('Livreur', 'Courier')}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {tr(
                  'Aucun livreur pour le moment. Vous pouvez confier la course à un livreur de votre choix.',
                  'No courier yet. You can hand the delivery to a courier of your choice.'
                )}
              </p>
            </div>
            <CourierAssign delivery={delivery} onAssigned={load} />
          </div>
        ) : null}

        {delivery.courier_has_account === false && ['acceptee', 'retiree', 'en_route'].includes(delivery.status) ? (
          <MerchantHandover delivery={delivery} onDone={load} />
        ) : null}

        {proofs.pickup_url || proofs.delivery_url ? (
          <div className="soft-card p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{tr('Preuves photo', 'Photo proofs')}</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {proofs.pickup_url ? (
                <figure>
                  <img src={proofs.pickup_url} alt={tr('Preuve de retrait', 'Pickup proof')} className="h-32 w-full rounded-xl object-cover" />
                  <figcaption className="mt-1 text-[11px] text-muted-foreground">{tr('Retrait', 'Pickup')} · {dateTime(delivery.picked_at)}</figcaption>
                </figure>
              ) : null}
              {proofs.delivery_url ? (
                <figure>
                  <img src={proofs.delivery_url} alt={tr('Preuve de remise', 'Handover proof')} className="h-32 w-full rounded-xl object-cover" />
                  <figcaption className="mt-1 text-[11px] text-muted-foreground">{tr('Remise', 'Handover')} · {dateTime(delivery.delivered_at)}</figcaption>
                </figure>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="soft-card p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{tr('Lien de suivi client', 'Customer tracking link')}</p>
          <div className="mt-2 flex items-center gap-2 rounded-2xl border border-border bg-muted/50 px-3 py-2.5">
            <span className="flex-1 truncate font-mono text-[11px] text-muted-foreground">{link}</span>
            <button type="button" onClick={copyLink} className="inline-flex items-center gap-1 rounded-full bg-foreground px-3 py-1.5 text-[11px] font-semibold text-background">
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {copied ? tr('Copié', 'Copied') : tr('Copier', 'Copy')}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to={`/suivi/${delivery.tracking_token}`} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-xs font-semibold">
              <MessageCircle className="h-3.5 w-3.5" /> {tr('Vue client', 'Customer view')}
            </Link>
            {['en_attente', 'acceptee', 'retiree'].includes(delivery.status) ? (
              <button
                type="button"
                onClick={cancel}
                disabled={cancelling}
                className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 px-3.5 py-2 text-xs font-semibold text-destructive disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" /> {cancelling ? tr('Annulation…', 'Cancelling…') : tr('Annuler la course', 'Cancel delivery')}
              </button>
            ) : null}
          </div>
        </div>

        <div className="soft-card p-5">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{tr('Journal de la course', 'Delivery log')}</p>
          <ActivityLog events={(data?.events || []).filter((e) => e.delivery_id === id)} />
        </div>

        {error ? <p className="rounded-2xl bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}
      </main>
    </div>
  );
}