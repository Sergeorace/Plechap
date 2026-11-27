import DeliveryRow from '@/components/merchant/DeliveryRow';
import { usePreferences } from '@/lib/preferences';

export default function DeliveryTable({ deliveries = [] }) {
  const { tr } = usePreferences();

  if (!deliveries.length) return null;

  return (
    <div className="soft-card overflow-hidden">
      <div className="hidden grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,0.9fr)_auto_1.2rem] items-center gap-3 border-b border-border/70 bg-muted/40 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:grid">
        <span>{tr('Réf. / Client', 'Ref. / Customer')}</span>
        <span>{tr('Destination', 'Destination')}</span>
        <span>{tr('Livreur', 'Courier')}</span>
        <span>{tr('Statut · Montant', 'Status · Amount')}</span>
        <span />
      </div>
      <div className="divide-y divide-border/60">
        {deliveries.map((delivery) => (
          <DeliveryRow key={delivery.id} delivery={delivery} />
        ))}
      </div>
    </div>
  );
}