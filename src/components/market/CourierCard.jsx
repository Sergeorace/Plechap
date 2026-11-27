import { Bike, MapPin, Phone, Star } from 'lucide-react';
import { telUrl } from '@/lib/contact';
import { usePreferences } from '@/lib/preferences';

export default function CourierCard({ courier }) {
  const { tr } = usePreferences();
  const available = !courier.busy;

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-3.5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
          {courier.full_name.slice(0, 1)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{courier.full_name}</p>
          <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
            {courier.zone ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {courier.zone}
              </span>
            ) : null}
            {courier.vehicle ? (
              <span className="inline-flex items-center gap-1">
                <Bike className="h-3 w-3" /> {courier.vehicle}
              </span>
            ) : null}
            {courier.rating ? (
              <span className="inline-flex items-center gap-0.5">
                <Star className="h-3 w-3 fill-current text-amber-500" /> {courier.rating}
              </span>
            ) : null}
          </p>
        </div>
        <span
          className={`pill text-[10px] ${
            available ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'
          }`}
        >
          {available ? tr('Disponible', 'Available') : tr('En course', 'On a delivery')}
        </span>
      </div>
      {courier.phone ? (
        <a
          href={telUrl(courier.phone)}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border px-3 py-2 text-xs font-semibold hover:bg-muted"
        >
          <Phone className="h-3.5 w-3.5" /> {courier.phone}
        </a>
      ) : null}
    </div>
  );
}