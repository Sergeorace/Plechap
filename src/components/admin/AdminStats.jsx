import { fcfa } from '@/lib/format';

export default function AdminStats({ stats }) {
  const cards = [
    { label: 'Courses actives', value: stats.active ?? 0 },
    { label: 'Sans livreur', value: stats.unassigned ?? 0 },
    { label: 'Livrées', value: stats.delivered ?? 0 },
    { label: 'Sous séquestre', value: fcfa(stats.escrow || 0) },
    { label: 'Versé aux livreurs', value: fcfa(stats.released || 0) },
    { label: 'Litiges ouverts', value: stats.disputes ?? 0 },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {cards.map((card) => (
        <div key={card.label} className="soft-card p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{card.label}</p>
          <p className="mt-2 font-display text-xl font-semibold leading-none">{card.value}</p>
        </div>
      ))}
    </div>
  );
}