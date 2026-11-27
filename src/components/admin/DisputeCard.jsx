import { useState } from 'react';
import { Loader2 } from 'lucide-react';

export default function DisputeCard({ dispute, onResolve }) {
  const [resolution, setResolution] = useState('');
  const [busy, setBusy] = useState(false);
  const resolved = dispute.status === 'resolu';

  const submit = async () => {
    if (!resolution.trim()) return;
    setBusy(true);
    try {
      await onResolve(dispute, resolution.trim());
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="soft-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">{dispute.delivery_ref || dispute.delivery_id.slice(-6)}</p>
          <p className="mt-1 text-sm font-semibold">{dispute.reason}</p>
          {dispute.details ? <p className="mt-1 text-xs text-muted-foreground">{dispute.details}</p> : null}
        </div>
        <span className={`pill border text-[10px] ${resolved ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-300 bg-amber-50 text-amber-900'}`}>
          {resolved ? 'Résolu' : 'Ouvert'}
        </span>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">Ouvert par : {dispute.opened_by === 'commercant' ? 'commerçant' : 'client'}</p>

      {resolved ? (
        <p className="mt-2 rounded-xl bg-muted/70 px-3 py-2 text-xs text-foreground/80">{dispute.resolution}</p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
            placeholder="Décision / note de résolution"
            className="min-w-0 flex-1 rounded-xl border border-border bg-card px-3 py-2 text-xs outline-none focus:border-primary/60"
          />
          <button
            type="button"
            onClick={submit}
            disabled={busy || !resolution.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-foreground px-3.5 py-2 text-[11px] font-bold text-background disabled:opacity-40"
          >
            {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Résoudre
          </button>
        </div>
      )}
    </div>
  );
}