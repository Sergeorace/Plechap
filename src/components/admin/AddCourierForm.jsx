import { useState } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import { apiError, callTrackard } from '@/api/trackard';

const ZONES = [
  'Agoè',
  'Agoè-Nyivé',
  'Adidogomé',
  'Baguida',
  'Bè',
  'Tokoin',
  'Hédzranawoé',
  'Kégué',
  'Akodessewa',
  'Lomé centre',
];

const EMPTY = { full_name: '', phone: '', zone: 'Agoè', vehicle: 'Moto' };

export default function AddCourierForm({ onCreated }) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const bind = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await callTrackard('courier_register', form);
      setNotice(`${form.full_name} ajouté en attente. Cliquez sur « Valider » pour l’activer.`);
      setForm({ ...EMPTY, zone: form.zone, vehicle: form.vehicle });
      await onCreated();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="soft-card space-y-3 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <UserPlus className="h-4 w-4 text-primary" /> Ajouter un livreur
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <input
          value={form.full_name}
          onChange={bind('full_name')}
          required
          placeholder="Nom complet"
          className="rounded-xl border border-border bg-card px-3 py-2.5 text-sm outline-none focus:border-primary"
        />
        <input
          value={form.phone}
          onChange={bind('phone')}
          required
          inputMode="tel"
          placeholder="Téléphone (ex. +228 90 00 00 00)"
          className="rounded-xl border border-border bg-card px-3 py-2.5 text-sm outline-none focus:border-primary"
        />
        <select
          value={form.zone}
          onChange={bind('zone')}
          className="rounded-xl border border-border bg-card px-3 py-2.5 text-sm outline-none focus:border-primary"
        >
          {ZONES.map((zone) => (
            <option key={zone} value={zone}>{zone}</option>
          ))}
        </select>
        <input
          value={form.vehicle}
          onChange={bind('vehicle')}
          placeholder="Véhicule (ex. Moto, Tricycle)"
          className="rounded-xl border border-border bg-card px-3 py-2.5 text-sm outline-none focus:border-primary"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2.5 text-xs font-bold text-secondary-foreground disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
          Ajouter le livreur
        </button>
        {notice ? <p className="text-[11px] font-semibold text-secondary">{notice}</p> : null}
        {error ? <p className="text-[11px] font-medium text-destructive">{error}</p> : null}
      </div>
    </form>
  );
}