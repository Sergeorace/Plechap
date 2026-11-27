import { ShieldCheck, ShieldOff, Loader2 } from 'lucide-react';

export default function CourierRow({ courier, onValidate, busy }) {
  const verified = courier.status === 'verifie';
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border/60 px-4 py-3 last:border-0">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-muted text-sm font-semibold">
        {courier.full_name.slice(0, 1)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{courier.full_name}</p>
        <p className="text-[11px] text-muted-foreground">
          {courier.phone} · {courier.zone || 'Lomé'} · {courier.vehicle || 'Moto'} · {courier.deliveries_count || 0} courses
        </p>
      </div>
      <span
        className={`pill border text-[10px] ${
          verified ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : courier.status === 'suspendu' ? 'border-destructive/30 bg-destructive/5 text-destructive' : 'border-amber-200 bg-amber-50 text-amber-900'
        }`}
      >
        {verified ? 'Vérifié' : courier.status === 'suspendu' ? 'Suspendu' : 'En attente'}
      </span>
      <button
        type="button"
        onClick={() => onValidate(courier, verified ? 'suspendu' : 'verifie')}
        disabled={busy}
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-bold disabled:opacity-50 ${
          verified ? 'border border-border text-muted-foreground' : 'bg-secondary text-secondary-foreground'
        }`}
      >
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : verified ? <ShieldOff className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
        {verified ? 'Suspendre' : 'Valider'}
      </button>
    </div>
  );
}