import { Check, X, Loader2, Clock } from 'lucide-react';
import { fcfa, timeAgo } from '@/lib/format';
import { usePreferences } from '@/lib/preferences';

export default function JobOfferCard({ delivery, onAccept, onDecline, busy }) {
  const { tr } = usePreferences();

  return (
    <div className="soft-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{delivery.code}</p>
          <p className="mt-1 truncate text-[15px] font-semibold">{delivery.merchant_name || tr('Boutique', 'Shop')}</p>
        </div>
        <span className="shrink-0 rounded-full bg-primary/10 px-3 py-1 text-sm font-bold text-primary">{fcfa(delivery.fee)}</span>
      </div>

      <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
        <Clock className="h-3 w-3" /> {tr('publiée', 'posted')} {timeAgo(delivery.created_date)}
      </p>

      {delivery.items_summary || delivery.package_desc ? (
        <p className="mt-2 rounded-xl bg-muted px-3 py-2 text-[12px] font-medium">
          {delivery.items_summary || delivery.package_desc}
        </p>
      ) : null}

      <div className="mt-3 space-y-2.5">
        <div className="flex gap-2.5">
          <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{tr('Retrait', 'Pickup')}</p>
            <p className="truncate text-[13px] font-semibold">{delivery.pickup_landmark || delivery.pickup_address}</p>
          </div>
        </div>
        <div className="ml-1 h-3 border-l-2 border-dashed border-border" />
        <div className="flex gap-2.5">
          <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full border-2 border-primary" />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{tr('Livraison', 'Delivery')}</p>
            <p className="truncate text-[13px] font-semibold">{delivery.dropoff_landmark}</p>
            <p className="truncate text-[11px] text-muted-foreground">{delivery.dropoff_address}</p>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onDecline(delivery)}
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-border bg-card px-4 py-3.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
          {tr('Décliner', 'Decline')}
        </button>
        <button
          type="button"
          onClick={() => onAccept(delivery)}
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-secondary px-4 py-3.5 text-sm font-bold text-secondary-foreground transition-transform active:scale-[0.99] disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          {tr('Accepter', 'Accept')}
        </button>
      </div>
    </div>
  );
}