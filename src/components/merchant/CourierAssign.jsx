import { useEffect, useState } from 'react';
import { Check, Loader2, Plus, UserPlus, X } from 'lucide-react';
import { apiError, callTrackard } from '@/api/trackard';
import { ZONES } from '@/lib/zones';
import { usePreferences } from '@/lib/preferences';

const inputBase =
  'w-full rounded-xl border border-border bg-card px-3 py-2.5 text-sm font-medium outline-none transition focus:border-primary/60 focus:ring-4 focus:ring-primary/10';

const emptyForm = { full_name: '', phone: '', zone: '' };

export default function CourierAssign({ delivery, onAssigned }) {
  const { tr } = usePreferences();
  const [open, setOpen] = useState(false);
  const [couriers, setCouriers] = useState(null);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || couriers) return;
    (async () => {
      try {
        const result = await callTrackard('merchant_couriers', { zone: delivery?.zone || '' });
        setCouriers(result.couriers || []);
      } catch (e) {
        setError(apiError(e));
        setCouriers([]);
      }
    })();
  }, [open, couriers, delivery?.zone]);

  const assign = async (courier) => {
    setBusyId(courier.id);
    setError('');
    try {
      await callTrackard('merchant_assign_courier', { delivery_id: delivery.id, courier_id: courier.id });
      onAssigned?.(courier);
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusyId('');
    }
  };

  const submitNew = async (event) => {
    event.preventDefault();
    if (!form.full_name.trim() || !form.phone.trim()) return;
    setSaving(true);
    setError('');
    try {
      const { courier } = await callTrackard('merchant_add_courier', form);
      await assign(courier);
    } catch (e) {
      setError(apiError(e));
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-semibold transition-colors hover:bg-muted"
      >
        <UserPlus className="h-4 w-4" /> {tr('Ajouter un livreur à cette course', 'Add a courier to this delivery')}
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {tr('Choisir un livreur', 'Choose a courier')}
        </p>
        <button type="button" onClick={() => setOpen(false)} className="text-muted-foreground" aria-label={tr('Fermer', 'Close')}>
          <X className="h-4 w-4" />
        </button>
      </div>

      {error ? <p className="mt-2 rounded-xl bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">{error}</p> : null}

      {!couriers ? (
        <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> {tr('Chargement des livreurs…', 'Loading couriers…')}
        </p>
      ) : couriers.length ? (
        <ul className="mt-2 max-h-72 divide-y divide-border/70 overflow-y-auto">
          {couriers.map((courier) => (
            <li key={courier.id} className="flex items-center gap-3 py-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                {courier.full_name.slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{courier.full_name}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {[courier.zone, courier.vehicle, courier.phone].filter(Boolean).join(' · ') || tr('Zone non précisée', 'Zone not set')}
                </p>
              </div>
              {courier.same_zone ? (
                <span className="pill hidden bg-accent text-[10px] text-accent-foreground sm:inline-flex">{tr('Sa zone', 'Matching zone')}</span>
              ) : null}
              <button
                type="button"
                onClick={() => assign(courier)}
                disabled={busyId === courier.id || saving}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-[11px] font-bold text-primary-foreground disabled:opacity-50"
              >
                {busyId === courier.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                {tr('Confier', 'Assign')}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          {tr('Aucun livreur disponible pour le moment.', 'No courier available right now.')}
        </p>
      )}

      {adding ? (
        <form onSubmit={submitNew} className="mt-3 space-y-2 border-t border-border/70 pt-3">
          <input
            className={inputBase}
            placeholder={tr('Nom du livreur', 'Courier name')}
            value={form.full_name}
            onChange={(e) => setForm((prev) => ({ ...prev, full_name: e.target.value }))}
            required
          />
          <input
            className={inputBase}
            placeholder={tr('Téléphone', 'Phone')}
            inputMode="tel"
            value={form.phone}
            onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
            required
          />
          <select
            className={inputBase}
            value={form.zone}
            onChange={(e) => setForm((prev) => ({ ...prev, zone: e.target.value }))}
          >
            <option value="">{tr('Zone du livreur (optionnel)', 'Courier zone (optional)')}</option>
            {ZONES.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-foreground px-4 py-2.5 text-xs font-bold text-background disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              {tr('Ajouter et confier', 'Add and assign')}
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="rounded-full border border-border px-4 py-2.5 text-xs font-semibold"
            >
              {tr('Annuler', 'Cancel')}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-dashed border-border px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:border-primary/40 hover:text-foreground"
        >
          <Plus className="h-3.5 w-3.5" /> {tr('Ce livreur n’est pas dans la liste', 'This courier is not in the list')}
        </button>
      )}
    </div>
  );
}