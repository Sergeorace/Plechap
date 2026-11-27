import { Link } from 'react-router-dom';
import { ChevronRight, MapPin, Phone } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { fcfa, timeAgo } from '@/lib/format';
import { usePreferences } from '@/lib/preferences';

export default function DeliveryRow({ delivery }) {
  const { tr } = usePreferences();

  return (
    <Link
      to={`/commercant/course/${delivery.id}`}
      className="group grid gap-2 px-4 py-3.5 transition-colors hover:bg-muted/50 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,0.9fr)_auto_1.2rem] sm:items-center sm:gap-3"
    >
      <div className="min-w-0">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{delivery.code}</p>
        <p className="truncate text-sm font-semibold">{delivery.client_name}</p>
      </div>

      <div className="min-w-0">
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{delivery.dropoff_landmark || delivery.dropoff_address}</span>
        </p>
        <p className="truncate text-[11px] text-muted-foreground/80">
          {timeAgo(delivery.created_date)}
          {delivery.zone ? ` · ${delivery.zone}` : ''}
        </p>
      </div>

      <div className="hidden min-w-0 sm:block">
        {delivery.courier_name ? (
          <p className="flex items-center gap-1 text-xs font-medium">
            <Phone className="h-3 w-3 shrink-0 text-muted-foreground" />
            <span className="truncate">{delivery.courier_name}</span>
          </p>
        ) : (
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-amber-600">
            {tr('À attribuer', 'Unassigned')}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2">
        <StatusBadge status={delivery.status} />
        <span className="ml-auto whitespace-nowrap text-sm font-semibold sm:ml-0">{fcfa(delivery.fee)}</span>
      </div>

      <ChevronRight className="hidden h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block" />
    </Link>
  );
}