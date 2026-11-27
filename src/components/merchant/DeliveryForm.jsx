import { useState } from 'react';
import { MapPin, Package, Wallet } from 'lucide-react';

const inputBase =
  'w-full rounded-2xl border border-border bg-card px-4 py-3.5 text-[15px] font-medium outline-none transition focus:border-primary/60 focus:ring-4 focus:ring-primary/10';

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between">
        <span className="text-[13px] font-semibold">{label}</span>
        {hint ? <span className="text-[11px] text-muted-foreground">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

const SLOTS = ['Dès que possible', '12h – 14h', '14h – 16h', '16h – 18h', 'Demain matin'];
const FEES = [1000, 1500, 2000, 2500];

export default function DeliveryForm({ merchant, onSubmit, submitting, error }) {
  const [form, setForm] = useState({
    client_name: '',
    client_phone: '',
    pickup_address: merchant?.pickup_address || '',
    pickup_landmark: merchant?.pickup_landmark || '',
    dropoff_address: '',
    dropoff_landmark: '',
    dropoff_notes: '',
    package_desc: '',
    package_size: 'moyen',
    fee: 1500,
    payment_method: 'mobile_money',
    time_slot: 'Dès que possible',
  });

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const ready =
    form.client_name.trim() && form.client_phone.trim() && form.dropoff_address.trim() && form.dropoff_landmark.trim() && Number(form.fee) > 0;

  const submit = (e) => {
    e.preventDefault();
    if (!ready || submitting) return;
    onSubmit({ ...form, fee: Number(form.fee) });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <section className="soft-card p-5">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-primary/10 text-primary"><MapPin className="h-4 w-4" /></span>
          Qui reçoit ?
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Nom du client">
            <input className={inputBase} value={form.client_name} onChange={set('client_name')} placeholder="Kafui D." />
          </Field>
          <Field label="Téléphone">
            <input className={inputBase} value={form.client_phone} onChange={set('client_phone')} placeholder="+228 90 00 00 00" inputMode="tel" />
          </Field>
        </div>
      </section>

      <section className="soft-card p-5">
        <h2 className="text-base font-semibold">Itinéraire</h2>
        <p className="mt-1 text-xs text-muted-foreground">Le point de repère est ce qui fait arriver le livreur du premier coup.</p>
        <div className="mt-4 space-y-3">
          <Field label="Retrait — quartier" hint="votre boutique">
            <input className={inputBase} value={form.pickup_address} onChange={set('pickup_address')} placeholder="Grand Marché, Lomé" />
          </Field>
          <Field label="Retrait — point de repère">
            <input className={inputBase} value={form.pickup_landmark} onChange={set('pickup_landmark')} placeholder="Allée 4, boutique bleue" />
          </Field>
          <div className="border-t border-dashed border-border pt-3">
            <Field label="Livraison — quartier">
              <input className={inputBase} value={form.dropoff_address} onChange={set('dropoff_address')} placeholder="Adidogomé, Lomé" />
            </Field>
          </div>
          <Field label="Livraison — point de repère précis" hint="obligatoire">
            <input className={inputBase} value={form.dropoff_landmark} onChange={set('dropoff_landmark')} placeholder="Près du château d’eau, portail vert" />
          </Field>
          <Field label="Instructions pour le livreur" hint="optionnel">
            <textarea className={`${inputBase} min-h-[76px] resize-none`} value={form.dropoff_notes} onChange={set('dropoff_notes')} placeholder="Appeler en arrivant, 2e rue à droite…" />
          </Field>
          <div>
            <span className="mb-1.5 block text-[13px] font-semibold">Créneau souhaité</span>
            <div className="flex flex-wrap gap-2">
              {SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, time_slot: slot }))}
                  className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                    form.time_slot === slot ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:border-primary/40'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="soft-card p-5">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-primary/10 text-primary"><Package className="h-4 w-4" /></span>
          Le colis
        </h2>
        <div className="mt-4 space-y-3">
          <Field label="Description">
            <input className={inputBase} value={form.package_desc} onChange={set('package_desc')} placeholder="Tissu wax 6 yards" />
          </Field>
          <div className="grid grid-cols-3 gap-2">
            {['petit', 'moyen', 'volumineux'].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, package_size: size }))}
                className={`rounded-2xl border px-3 py-3 text-xs font-semibold capitalize transition ${
                  form.package_size === size ? 'border-secondary bg-secondary text-secondary-foreground' : 'border-border bg-card text-muted-foreground'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="soft-card p-5">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-primary/10 text-primary"><Wallet className="h-4 w-4" /></span>
          Frais et paiement
        </h2>
        <div className="mt-4 space-y-3">
          <div>
            <span className="mb-1.5 block text-[13px] font-semibold">Frais de livraison</span>
            <div className="flex flex-wrap gap-2">
              {FEES.map((fee) => (
                <button
                  key={fee}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, fee }))}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                    Number(form.fee) === fee ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:border-primary/40'
                  }`}
                >
                  {fee.toLocaleString('fr-FR')} F
                </button>
              ))}
            </div>
            <input
              type="number"
              min="100"
              className={`${inputBase} mt-2`}
              value={form.fee}
              onChange={set('fee')}
              aria-label="Montant des frais en FCFA"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { key: 'mobile_money', label: 'Mobile Money', hint: 'sous séquestre' },
              { key: 'cash', label: 'Espèces', hint: 'à la remise' },
            ].map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, payment_method: option.key }))}
                className={`rounded-2xl border px-4 py-3 text-left transition ${
                  form.payment_method === option.key ? 'border-secondary bg-secondary text-secondary-foreground' : 'border-border bg-card'
                }`}
              >
                <span className="block text-[13px] font-semibold">{option.label}</span>
                <span className={`text-[11px] ${form.payment_method === option.key ? 'text-secondary-foreground/70' : 'text-muted-foreground'}`}>{option.hint}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {error ? <p className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">{error}</p> : null}

      <button
        type="submit"
        disabled={!ready || submitting}
        className="w-full rounded-2xl bg-primary px-6 py-4 text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.99] disabled:opacity-40"
      >
        {submitting ? 'Création de la course…' : 'Créer la course et générer le lien client'}
      </button>
    </form>
  );
}