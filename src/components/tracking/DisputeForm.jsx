import { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';

export default function DisputeForm({ onSubmit, busy, error }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('Colis non reçu');
  const [details, setDetails] = useState('');

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground underline decoration-dotted underline-offset-4"
      >
        <AlertTriangle className="h-3.5 w-3.5" /> Signaler un problème
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ reason, details });
      }}
      className="rounded-2xl border border-border bg-card p-4"
    >
      <p className="text-sm font-semibold">Ouvrir un litige</p>
      <p className="mt-0.5 text-xs text-muted-foreground">L’équipe Pléchap gèle le paiement et vous rappelle sous 24 h.</p>
      <select
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="mt-3 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-medium outline-none"
      >
        {['Colis non reçu', 'Colis endommagé', 'Retard important', 'Le livreur ne trouve pas l’adresse', 'Autre'].map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
      <textarea
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        placeholder="Décrivez ce qui s’est passé (facultatif)"
        className="mt-2 min-h-[72px] w-full resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none"
      />
      <div className="mt-2 flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-foreground px-4 py-2.5 text-xs font-semibold text-background disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Envoyer le litige
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-border px-4 py-2.5 text-xs font-semibold">
          Annuler
        </button>
      </div>
      {error ? <p className="mt-2 text-xs font-medium text-destructive">{error}</p> : null}
    </form>
  );
}