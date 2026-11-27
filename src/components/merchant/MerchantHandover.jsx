import { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { apiError, callTrackard } from '@/api/trackard';
import { usePreferences } from '@/lib/preferences';

export default function MerchantHandover({ delivery, onDone }) {
  const { tr } = usePreferences();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (!code.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      await callTrackard('merchant_deliver', { delivery_id: delivery.id, code });
      onDone?.();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="soft-card space-y-3 p-5">
      <div>
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          <CheckCircle2 className="h-3.5 w-3.5" /> {tr('Valider la remise', 'Confirm the handover')}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {tr(
            'Ce livreur n’a pas de compte Pléchap : saisissez le code à 4 chiffres donné par le client pour clôturer la course.',
            'This courier has no Pléchap account: enter the 4-digit code given by the customer to close the delivery.'
          )}
        </p>
      </div>
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 4))}
          inputMode="numeric"
          placeholder="0000"
          aria-label={tr('Code de remise', 'Handover code')}
          className="w-28 rounded-xl border border-border bg-card px-3 py-2.5 text-center font-mono text-lg font-bold tracking-[0.3em] outline-none focus:border-primary/60 focus:ring-4 focus:ring-primary/10"
        />
        <button
          type="submit"
          disabled={!code.trim() || busy}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-secondary px-4 py-2.5 text-sm font-semibold text-secondary-foreground disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          {tr('Clôturer la course', 'Close the delivery')}
        </button>
      </div>
      {error ? <p className="rounded-xl bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">{error}</p> : null}
    </form>
  );
}