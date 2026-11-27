import { CheckCircle2, ShieldCheck, Truck, Wallet } from 'lucide-react';
import { usePreferences } from '@/lib/preferences';

const amount = (value) => Number(value || 0).toLocaleString('fr-FR');

export default function MerchantStats({ stats = {} }) {
  const { tr } = usePreferences();

  const cards = [
    {
      label: tr('Courses en cours', 'Active deliveries'),
      value: String(stats.active ?? 0),
      hint: tr('en attente, retrait ou en route', 'waiting, picked up or on the way'),
      icon: Truck,
      tone: 'bg-primary/10 text-primary',
    },
    {
      label: tr('Courses livrées', 'Delivered'),
      value: String(stats.done ?? 0),
      hint: tr('remises confirmées', 'confirmed handovers'),
      icon: CheckCircle2,
      tone: 'bg-emerald-500/10 text-emerald-600',
    },
    {
      label: tr('Sous séquestre', 'In escrow'),
      value: amount(stats.escrow),
      hint: tr('FCFA libérés à la remise', 'FCFA released on handover'),
      icon: ShieldCheck,
      tone: 'bg-secondary/10 text-secondary',
    },
    {
      label: tr('Déjà versé', 'Paid out'),
      value: amount(stats.paid_out),
      hint: tr('FCFA de courses livrées', 'FCFA from delivered orders'),
      icon: Wallet,
      tone: 'bg-sky-500/10 text-sky-600',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="soft-card p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{card.label}</p>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${card.tone}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-tight">{card.value}</p>
            <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">{card.hint}</p>
          </div>
        );
      })}
    </div>
  );
}