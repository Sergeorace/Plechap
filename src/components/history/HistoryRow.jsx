import { Link } from 'react-router-dom';
import { MapPin, Bike, ChevronRight } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { dateTime, fcfa } from '@/lib/format';

export default function HistoryRow({ delivery, role }) {
  const linkable = role === 'commercant' || ['acceptee', 'retiree', 'en_route', 'livree'].includes(delivery.status);
  const to = role === 'livreur' ? `/livreur/course/${delivery.id}` : `/commercant/course/${delivery.id}`;

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{delivery.code}</p>
          <p className="mt-1 truncate text-[15px] font-semibold">
            {role === 'livreur' ? delivery.merchant_name : delivery.client_name}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{delivery.dropoff_landmark || delivery.dropoff_address}</span>
          </p>
        </div>
        {linkable ? <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" /> : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <StatusBadge status={delivery.status} />
        <span className="pill border border-border bg-muted/60 text-[11px] text-muted-foreground">{fcfa(delivery.fee)}</span>
        {role === 'commercant' && delivery.courier_name ? (
          <span className="pill border border-border bg-muted/60 text-[11px] text-muted-foreground">
            <Bike className="h-3 w-3" /> {delivery.courier_name}
          </span>
        ) : null}
        <span className="ml-auto text-[11px] text-muted-foreground/80">
          {dateTime(delivery.delivered_at || delivery.updated_date)}
        </span>
      </div>
    </>
  );

  if (!linkable) return <div className="p-4 sm:p-5">{body}</div>;

  return (
    <Link
      to={to}
      className="soft-card group block p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg sm:p-5"
    >
      {body}
    </Link>
  );
}